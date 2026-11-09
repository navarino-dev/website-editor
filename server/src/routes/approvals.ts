import { Router, type Request } from "express";
import type { Db } from "@paperclipai/db";
import {
  addApprovalCommentSchema,
  createApprovalSchema,
  requestApprovalRevisionSchema,
  resolveApprovalSchema,
  resubmitApprovalSchema,
} from "@paperclipai/shared";
import { validate } from "../middleware/validate.js";
import { logger } from "../middleware/logger.js";
import {
  approvalService,
  heartbeatService,
  issueApprovalService,
  logActivity,
  secretService,
} from "../services/index.js";
import { assertBoard, assertCompanyAccess, assertCanApproveSafety, getActorInfo } from "./authz.js";
import { issueService } from "../services/issues.js";
import { redactEventPayload } from "../redaction.js";
import type { PluginWorkerManager } from "../services/plugin-worker-manager.js";

function redactApprovalPayload<T extends { payload: Record<string, unknown> }>(approval: T): T {
  return {
    ...approval,
    payload: redactEventPayload(approval.payload) ?? {},
  };
}

export function approvalRoutes(
  db: Db,
  options: { pluginWorkerManager?: PluginWorkerManager } = {},
) {
  const router = Router();
  const svc = approvalService(db);
  const heartbeat = heartbeatService(db, {
    pluginWorkerManager: options.pluginWorkerManager,
  });
  const issueApprovalsSvc = issueApprovalService(db);
  const issuesSvc = issueService(db);
  const secretsSvc = secretService(db);
  const strictSecretsMode = process.env.PAPERCLIP_SECRETS_STRICT_MODE === "true";

  async function requireApprovalAccess(req: Request, id: string) {
    const approval = await svc.getById(id);
    if (!approval) {
      return null;
    }
    assertCompanyAccess(req, approval.companyId);
    return approval;
  }

  type RequesterWakeReason = "approval_approved" | "approval_rejected" | "approval_revision_requested";
  const WAKE_SOURCE_BY_REASON: Record<RequesterWakeReason, string> = {
    approval_approved: "approval.approved",
    approval_rejected: "approval.rejected",
    approval_revision_requested: "approval.revision_requested",
  };

  /**
   * Wake the agent that asked for this approval so it can act on the decision.
   * Never throws: a failed wake is logged and recorded in the activity log.
   */
  async function queueRequesterWakeup(
    approval: { id: string; companyId: string; status: string; requestedByAgentId: string | null; decisionNote?: string | null },
    reason: RequesterWakeReason,
    req: Request,
    knownLinkedIssueIds?: string[],
  ): Promise<void> {
    if (!approval.requestedByAgentId) return;
    const linkedIssueIds =
      knownLinkedIssueIds ?? (await issueApprovalsSvc.listIssuesForApproval(approval.id)).map((issue) => issue.id);
    const primaryIssueId = linkedIssueIds[0] ?? null;
    const decisionNote = approval.decisionNote ?? null;
    try {
      const wakeRun = await heartbeat.wakeup(approval.requestedByAgentId, {
        source: "automation",
        triggerDetail: "system",
        reason,
        payload: {
          approvalId: approval.id,
          approvalStatus: approval.status,
          decisionNote,
          issueId: primaryIssueId,
          issueIds: linkedIssueIds,
        },
        requestedByActorType: "user",
        requestedByActorId: req.actor.userId ?? "board",
        contextSnapshot: {
          source: WAKE_SOURCE_BY_REASON[reason],
          approvalId: approval.id,
          approvalStatus: approval.status,
          decisionNote,
          issueId: primaryIssueId,
          issueIds: linkedIssueIds,
          taskId: primaryIssueId,
          wakeReason: reason,
        },
      });

      await logActivity(db, {
        companyId: approval.companyId,
        actorType: "user",
        actorId: req.actor.userId ?? "board",
        action: "approval.requester_wakeup_queued",
        entityType: "approval",
        entityId: approval.id,
        details: {
          requesterAgentId: approval.requestedByAgentId,
          wakeRunId: wakeRun?.id ?? null,
          linkedIssueIds,
          reason,
        },
      });
    } catch (err) {
      logger.warn(
        {
          err,
          approvalId: approval.id,
          requestedByAgentId: approval.requestedByAgentId,
          reason,
        },
        "failed to queue requester wakeup after approval decision",
      );
      await logActivity(db, {
        companyId: approval.companyId,
        actorType: "user",
        actorId: req.actor.userId ?? "board",
        action: "approval.requester_wakeup_failed",
        entityType: "approval",
        entityId: approval.id,
        details: {
          requesterAgentId: approval.requestedByAgentId,
          linkedIssueIds,
          reason,
          error: err instanceof Error ? err.message : String(err),
        },
      });
    }
  }

  router.get("/companies/:companyId/approvals", async (req, res) => {
    const companyId = req.params.companyId as string;
    assertCompanyAccess(req, companyId);
    const status = req.query.status as string | undefined;
    const result = await svc.list(companyId, status);
    res.json(result.map((approval) => redactApprovalPayload(approval)));
  });

  router.get("/approvals/:id", async (req, res) => {
    const id = req.params.id as string;
    const approval = await svc.getById(id);
    if (!approval) {
      res.status(404).json({ error: "Approval not found" });
      return;
    }
    assertCompanyAccess(req, approval.companyId);
    res.json(redactApprovalPayload(approval));
  });

  router.post("/companies/:companyId/approvals", validate(createApprovalSchema), async (req, res) => {
    const companyId = req.params.companyId as string;
    assertCompanyAccess(req, companyId);
    const rawIssueIds = req.body.issueIds;
    const issueIds = Array.isArray(rawIssueIds)
      ? rawIssueIds.filter((value: unknown): value is string => typeof value === "string")
      : [];
    const uniqueIssueIds = Array.from(new Set(issueIds));
    const { issueIds: _issueIds, ...approvalInput } = req.body;
    const normalizedPayload =
      approvalInput.type === "hire_agent"
        ? await secretsSvc.normalizeHireApprovalPayloadForPersistence(
            companyId,
            approvalInput.payload,
            { strictMode: strictSecretsMode },
          )
        : approvalInput.payload;

    const actor = getActorInfo(req);
    const approval = await svc.create(companyId, {
      ...approvalInput,
      payload: normalizedPayload,
      requestedByUserId: actor.actorType === "user" ? actor.actorId : null,
      requestedByAgentId:
        approvalInput.requestedByAgentId ?? (actor.actorType === "agent" ? actor.actorId : null),
      status: "pending",
      decisionNote: null,
      decidedByUserId: null,
      decidedAt: null,
      updatedAt: new Date(),
    });

    if (uniqueIssueIds.length > 0) {
      await issueApprovalsSvc.linkManyForApproval(approval.id, uniqueIssueIds, {
        agentId: actor.agentId,
        userId: actor.actorType === "user" ? actor.actorId : null,
      });
    }

    await logActivity(db, {
      companyId,
      actorType: actor.actorType,
      actorId: actor.actorId,
      agentId: actor.agentId,
      action: "approval.created",
      entityType: "approval",
      entityId: approval.id,
      details: { type: approval.type, issueIds: uniqueIssueIds },
    });

    res.status(201).json(redactApprovalPayload(approval));
  });

  router.get("/approvals/:id/issues", async (req, res) => {
    const id = req.params.id as string;
    const approval = await svc.getById(id);
    if (!approval) {
      res.status(404).json({ error: "Approval not found" });
      return;
    }
    assertCompanyAccess(req, approval.companyId);
    const issues = await issueApprovalsSvc.listIssuesForApproval(id);
    res.json(issues);
  });

  router.post("/approvals/:id/approve", validate(resolveApprovalSchema), async (req, res) => {
    assertBoard(req);
    const id = req.params.id as string;
    const existing = await requireApprovalAccess(req, id);
    if (!existing) {
      res.status(404).json({ error: "Approval not found" });
      return;
    }
    if (existing.type === "safety_review_required") {
      assertCanApproveSafety(req, existing.companyId);
    }
    const decidedByUserId = req.actor.userId ?? "board";
    const { approval, applied } = await svc.approve(id, decidedByUserId, req.body.decisionNote);

    if (applied) {
      const linkedIssues = await issueApprovalsSvc.listIssuesForApproval(approval.id);
      const linkedIssueIds = linkedIssues.map((issue) => issue.id);
      const primaryIssueId = linkedIssueIds[0] ?? null;

      await logActivity(db, {
        companyId: approval.companyId,
        actorType: "user",
        actorId: req.actor.userId ?? "board",
        action: "approval.approved",
        entityType: "approval",
        entityId: approval.id,
        details: {
          type: approval.type,
          requestedByAgentId: approval.requestedByAgentId,
          linkedIssueIds,
        },
      });

      if (approval.type === "safety_review_required") {
        const priorStatus =
          typeof approval.payload?.priorStatus === "string" ? (approval.payload.priorStatus as string) : "todo";
        const approverName = req.actor.userName ?? req.actor.userEmail ?? "an admin";
        for (const iss of linkedIssues) {
          if (iss.status === "blocked") {
            await issuesSvc.update(iss.id, { status: priorStatus });
          }
          await issuesSvc.addComment(
            iss.id,
            `**Safety review approved by ${approverName}.** Work resumed.`,
            {},
            {
              authorType: "system",
              presentation: { kind: "system_notice", tone: "success", title: "Safety review approved", detailsDefaultOpen: false },
            },
          );
        }
      }

      if (approval.type === "deploy_failed_review") {
        const approverName = req.actor.userName ?? req.actor.userEmail ?? "an admin";
        for (const iss of linkedIssues) {
          if (iss.status === "blocked") {
            await issuesSvc.update(iss.id, { status: "in_progress" });
          }
          await issuesSvc.addComment(
            iss.id,
            `**Republishing approved by ${approverName}.** The team is republishing your change now.`,
            {},
            {
              authorType: "system",
              presentation: { kind: "system_notice", tone: "success", title: "Republishing approved", detailsDefaultOpen: false },
            },
          );
        }
        for (const iss of linkedIssues) {
          if (iss.assigneeAgentId) {
            try {
              await heartbeat.wakeup(iss.assigneeAgentId, {
                source: "automation",
                triggerDetail: "system",
                reason: "deploy_failed",
                payload: { issueId: iss.id },
                requestedByActorType: "user",
                requestedByActorId: req.actor.userId ?? "board",
                contextSnapshot: { source: "approval.approved", issueId: iss.id, taskId: iss.id, wakeReason: "deploy_failed" },
              });
              await logActivity(db, {
                companyId: approval.companyId,
                actorType: "user",
                actorId: req.actor.userId ?? "board",
                action: "deployment.retry_requested",
                entityType: "issue",
                entityId: iss.id,
                details: { issueId: iss.id, via: "admin_approval" },
              });
            } catch (err) {
              logger.warn({ err, approvalId: approval.id }, "failed to wake editor after deploy_failed_review approval");
            }
          }
        }
      }

      await queueRequesterWakeup(approval, "approval_approved", req, linkedIssueIds);
    }

    res.json(redactApprovalPayload(approval));
  });

  router.post("/approvals/:id/reject", validate(resolveApprovalSchema), async (req, res) => {
    assertBoard(req);
    const id = req.params.id as string;
    const existing = await requireApprovalAccess(req, id);
    if (!existing) {
      res.status(404).json({ error: "Approval not found" });
      return;
    }
    if (existing.type === "safety_review_required") {
      assertCanApproveSafety(req, existing.companyId);
    }
    const decidedByUserId = req.actor.userId ?? "board";
    const { approval, applied } = await svc.reject(id, decidedByUserId, req.body.decisionNote);

    if (applied) {
      await logActivity(db, {
        companyId: approval.companyId,
        actorType: "user",
        actorId: req.actor.userId ?? "board",
        action: "approval.rejected",
        entityType: "approval",
        entityId: approval.id,
        details: { type: approval.type },
      });

      if (approval.type === "safety_review_required") {
        const approverName = req.actor.userName ?? req.actor.userEmail ?? "an admin";
        const linked = await issueApprovalsSvc.listIssuesForApproval(approval.id);
        for (const iss of linked) {
          await issuesSvc.addComment(
            iss.id,
            `**Safety review declined by ${approverName}.** This change will not proceed.`,
            {},
            {
              authorType: "system",
              presentation: { kind: "system_notice", tone: "danger", title: "Safety review declined", detailsDefaultOpen: false },
            },
          );
        }
      }

      if (approval.type === "deploy_failed_review") {
        const approverName = req.actor.userName ?? req.actor.userEmail ?? "an admin";
        const linked = await issueApprovalsSvc.listIssuesForApproval(approval.id);
        for (const iss of linked) {
          await issuesSvc.addComment(
            iss.id,
            `**Republishing set aside by ${approverName}.** This change was left as-is for now.`,
            {},
            {
              authorType: "system",
              presentation: { kind: "system_notice", tone: "warning", title: "Republishing set aside", detailsDefaultOpen: false },
            },
          );
        }
      }

      // Only board-approval requests wake on a "no": waking on a rejected safety review would
      // start the held work anyway, and other approval types never asked for it.
      if (approval.type === "request_board_approval") {
        await queueRequesterWakeup(approval, "approval_rejected", req);
      }
    }

    res.json(redactApprovalPayload(approval));
  });

  router.post(
    "/approvals/:id/request-revision",
    validate(requestApprovalRevisionSchema),
    async (req, res) => {
      assertBoard(req);
      const id = req.params.id as string;
      if (!(await requireApprovalAccess(req, id))) {
        res.status(404).json({ error: "Approval not found" });
        return;
      }
      const decidedByUserId = req.actor.userId ?? "board";
      const approval = await svc.requestRevision(id, decidedByUserId, req.body.decisionNote);

      await logActivity(db, {
        companyId: approval.companyId,
        actorType: "user",
        actorId: req.actor.userId ?? "board",
        action: "approval.revision_requested",
        entityType: "approval",
        entityId: approval.id,
        details: { type: approval.type },
      });

      if (approval.type === "request_board_approval") {
        await queueRequesterWakeup(approval, "approval_revision_requested", req);
      }

      res.json(redactApprovalPayload(approval));
    },
  );

  router.post("/approvals/:id/resubmit", validate(resubmitApprovalSchema), async (req, res) => {
    const id = req.params.id as string;
    const existing = await svc.getById(id);
    if (!existing) {
      res.status(404).json({ error: "Approval not found" });
      return;
    }
    assertCompanyAccess(req, existing.companyId);

    if (req.actor.type === "agent" && req.actor.agentId !== existing.requestedByAgentId) {
      res.status(403).json({ error: "Only requesting agent can resubmit this approval" });
      return;
    }

    const normalizedPayload = req.body.payload
      ? existing.type === "hire_agent"
        ? await secretsSvc.normalizeHireApprovalPayloadForPersistence(
            existing.companyId,
            req.body.payload,
            { strictMode: strictSecretsMode },
          )
        : req.body.payload
      : undefined;
    const approval = await svc.resubmit(id, normalizedPayload);
    const actor = getActorInfo(req);
    await logActivity(db, {
      companyId: approval.companyId,
      actorType: actor.actorType,
      actorId: actor.actorId,
      agentId: actor.agentId,
      action: "approval.resubmitted",
      entityType: "approval",
      entityId: approval.id,
      details: { type: approval.type },
    });
    res.json(redactApprovalPayload(approval));
  });

  router.get("/approvals/:id/comments", async (req, res) => {
    const id = req.params.id as string;
    const approval = await svc.getById(id);
    if (!approval) {
      res.status(404).json({ error: "Approval not found" });
      return;
    }
    assertCompanyAccess(req, approval.companyId);
    const comments = await svc.listComments(id);
    res.json(comments);
  });

  router.post("/approvals/:id/comments", validate(addApprovalCommentSchema), async (req, res) => {
    const id = req.params.id as string;
    const approval = await svc.getById(id);
    if (!approval) {
      res.status(404).json({ error: "Approval not found" });
      return;
    }
    assertCompanyAccess(req, approval.companyId);
    const actor = getActorInfo(req);
    const comment = await svc.addComment(id, req.body.body, {
      agentId: actor.agentId ?? undefined,
      userId: actor.actorType === "user" ? actor.actorId : undefined,
    });

    await logActivity(db, {
      companyId: approval.companyId,
      actorType: actor.actorType,
      actorId: actor.actorId,
      agentId: actor.agentId,
      action: "approval.comment_added",
      entityType: "approval",
      entityId: approval.id,
      details: { commentId: comment.id },
    });

    res.status(201).json(comment);
  });

  return router;
}
