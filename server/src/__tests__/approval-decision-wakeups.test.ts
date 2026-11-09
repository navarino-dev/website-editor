import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockApprovalService = vi.hoisted(() => ({
  list: vi.fn(),
  getById: vi.fn(),
  create: vi.fn(),
  approve: vi.fn(),
  reject: vi.fn(),
  requestRevision: vi.fn(),
  resubmit: vi.fn(),
  listComments: vi.fn(),
  addComment: vi.fn(),
}));

const mockHeartbeatService = vi.hoisted(() => ({
  wakeup: vi.fn(),
}));

const mockIssueApprovalService = vi.hoisted(() => ({
  listIssuesForApproval: vi.fn(),
  linkManyForApproval: vi.fn(),
}));

const mockSecretService = vi.hoisted(() => ({
  normalizeHireApprovalPayloadForPersistence: vi.fn(),
}));

const mockLogActivity = vi.hoisted(() => vi.fn());

const mockIssueSvc = vi.hoisted(() => ({ addComment: vi.fn(async () => ({})) }));

function registerModuleMocks() {
  vi.doMock("../services/issues.js", () => ({ issueService: () => mockIssueSvc }));
  vi.doMock("../services/index.js", () => ({
    approvalService: () => mockApprovalService,
    heartbeatService: () => mockHeartbeatService,
    issueApprovalService: () => mockIssueApprovalService,
    logActivity: mockLogActivity,
    secretService: () => mockSecretService,
  }));
}

async function createApp(actorOverrides: Record<string, unknown> = {}) {
  const [{ errorHandler }, { approvalRoutes }] = await Promise.all([
    import("../middleware/index.js"),
    import("../routes/approvals.js"),
  ]);
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    (req as any).actor = {
      type: "board",
      userId: "user-1",
      companyIds: ["company-1"],
      source: "session",
      isInstanceAdmin: false,
      ...actorOverrides,
    };
    next();
  });
  app.use("/api", approvalRoutes({} as any));
  app.use(errorHandler);
  return app;
}

async function createAgentApp() {
  const [{ errorHandler }, { approvalRoutes }] = await Promise.all([
    import("../middleware/index.js"),
    import("../routes/approvals.js"),
  ]);
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    (req as any).actor = {
      type: "agent",
      agentId: "agent-1",
      companyId: "company-1",
      source: "api_key",
      isInstanceAdmin: false,
    };
    next();
  });
  app.use("/api", approvalRoutes({} as any));
  app.use(errorHandler);
  return app;
}

describe("approval decisions wake the requesting agent", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.doUnmock("../services/index.js");
    vi.doUnmock("../routes/approvals.js");
    vi.doUnmock("../routes/authz.js");
    vi.doUnmock("../middleware/index.js");
    registerModuleMocks();
    vi.clearAllMocks();
    mockApprovalService.list.mockReset();
    mockApprovalService.getById.mockReset();
    mockApprovalService.create.mockReset();
    mockApprovalService.approve.mockReset();
    mockApprovalService.reject.mockReset();
    mockApprovalService.requestRevision.mockReset();
    mockApprovalService.resubmit.mockReset();
    mockApprovalService.listComments.mockReset();
    mockApprovalService.addComment.mockReset();
    mockHeartbeatService.wakeup.mockReset();
    mockIssueApprovalService.listIssuesForApproval.mockReset();
    mockIssueApprovalService.linkManyForApproval.mockReset();
    mockSecretService.normalizeHireApprovalPayloadForPersistence.mockReset();
    mockLogActivity.mockReset();
    mockHeartbeatService.wakeup.mockResolvedValue({ id: "wake-1" });
    mockIssueApprovalService.listIssuesForApproval.mockResolvedValue([{ id: "issue-1" }]);
    mockLogActivity.mockResolvedValue(undefined);
  });

  const AGENT_ID = "agent-1";
  function approvalRow(overrides: Record<string, unknown> = {}) {
    return {
      id: "approval-1",
      companyId: "company-1",
      type: "request_board_approval",
      status: "pending",
      payload: {},
      requestedByAgentId: AGENT_ID,
      decisionNote: null,
      ...overrides,
    };
  }

  it("wakes the requesting agent when an approval is rejected", async () => {
    mockApprovalService.getById.mockResolvedValue(approvalRow());
    mockApprovalService.reject.mockResolvedValue({
      approval: approvalRow({ status: "rejected", decisionNote: "Wrong phone" }),
      applied: true,
    });

    const res = await request(await createApp())
      .post("/api/approvals/approval-1/reject")
      .send({ decisionNote: "Wrong phone" });

    expect(res.status).toBe(200);
    expect(mockHeartbeatService.wakeup).toHaveBeenCalledWith(
      AGENT_ID,
      expect.objectContaining({
        reason: "approval_rejected",
        payload: expect.objectContaining({ approvalId: "approval-1", decisionNote: "Wrong phone", issueId: "issue-1" }),
        contextSnapshot: expect.objectContaining({ wakeReason: "approval_rejected", issueId: "issue-1" }),
      }),
    );
  });

  it("wakes the requesting agent when a revision is requested", async () => {
    mockApprovalService.getById.mockResolvedValue(approvalRow());
    mockApprovalService.requestRevision.mockResolvedValue(
      approvalRow({ status: "revision_requested", decisionNote: "Lead with the commute" }),
    );

    const res = await request(await createApp())
      .post("/api/approvals/approval-1/request-revision")
      .send({ decisionNote: "Lead with the commute" });

    expect(res.status).toBe(200);
    expect(mockHeartbeatService.wakeup).toHaveBeenCalledWith(
      AGENT_ID,
      expect.objectContaining({
        reason: "approval_revision_requested",
        payload: expect.objectContaining({ approvalId: "approval-1", decisionNote: "Lead with the commute" }),
      }),
    );
  });

  it("does not wake anyone when the approval has no requesting agent", async () => {
    mockApprovalService.getById.mockResolvedValue(approvalRow({ requestedByAgentId: null }));
    mockApprovalService.reject.mockResolvedValue({
      approval: approvalRow({ status: "rejected", requestedByAgentId: null }),
      applied: true,
    });

    const res = await request(await createApp()).post("/api/approvals/approval-1/reject").send({});

    expect(res.status).toBe(200);
    expect(mockHeartbeatService.wakeup).not.toHaveBeenCalled();
  });

  it("does not wake when a reject was not applied (already decided)", async () => {
    mockApprovalService.getById.mockResolvedValue(approvalRow({ status: "rejected" }));
    mockApprovalService.reject.mockResolvedValue({
      approval: approvalRow({ status: "rejected" }),
      applied: false,
    });

    const res = await request(await createApp()).post("/api/approvals/approval-1/reject").send({});

    expect(res.status).toBe(200);
    expect(mockHeartbeatService.wakeup).not.toHaveBeenCalled();
  });
  it("does not wake anyone when a safety review is rejected (Navarino's held requests stay held)", async () => {
    mockApprovalService.getById.mockResolvedValue(approvalRow({ type: "safety_review_required" }));
    mockApprovalService.reject.mockResolvedValue({
      approval: approvalRow({ type: "safety_review_required", status: "rejected" }),
      applied: true,
    });

    const res = await request(await createApp({ isInstanceAdmin: true })).post("/api/approvals/approval-1/reject").send({});

    expect(res.status).toBe(200);
    expect(mockHeartbeatService.wakeup).not.toHaveBeenCalled();
  });

  it("does not wake anyone when a revision is requested on a safety review", async () => {
    mockApprovalService.getById.mockResolvedValue(approvalRow({ type: "safety_review_required" }));
    mockApprovalService.requestRevision.mockResolvedValue(approvalRow({ type: "safety_review_required", status: "revision_requested" }));

    const res = await request(await createApp()).post("/api/approvals/approval-1/request-revision").send({ decisionNote: "x" });

    expect(res.status).toBe(200);
    expect(mockHeartbeatService.wakeup).not.toHaveBeenCalled();
  });

  it("does not wake on a rejected hire approval (only board-approval requests wake on reject)", async () => {
    mockApprovalService.getById.mockResolvedValue(approvalRow({ type: "hire_agent" }));
    mockApprovalService.reject.mockResolvedValue({ approval: approvalRow({ type: "hire_agent", status: "rejected" }), applied: true });

    const res = await request(await createApp()).post("/api/approvals/approval-1/reject").send({});

    expect(res.status).toBe(200);
    expect(mockHeartbeatService.wakeup).not.toHaveBeenCalled();
  });
});
