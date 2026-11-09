import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { evaluateAndGate } from "../services/safety-gate.js";

const agentId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

const mockWakeup = vi.hoisted(() => vi.fn(async () => undefined));
const mockCompanyGetById = vi.hoisted(() => vi.fn());
const mockLogActivity = vi.hoisted(() => vi.fn(async () => undefined));
const mockIssueService = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  createChild: vi.fn(),
  getById: vi.fn(),
  getByIdentifier: vi.fn(async () => null),
  getComment: vi.fn(),
  getCommentCursor: vi.fn(),
  getRelationSummaries: vi.fn(),
  listWakeableBlockedDependents: vi.fn(),
  getWakeableParentAfterChildCompletion: vi.fn(),
  findMentionedAgents: vi.fn(async () => []),
}));

vi.mock("../services/safety-gate.js", () => ({
  evaluateAndGate: vi.fn(async () => ({ gated: false })),
}));

vi.mock("../services/index.js", () => ({
  accessService: () => ({
    canUser: vi.fn(async () => true),
    decide: vi.fn(async (input: { action?: string }) => ({
      allowed: true,
      action: input.action,
      reason: "allow_explicit_grant",
      explanation: "Allowed by test grant.",
    })),
    hasPermission: vi.fn(async () => true),
  }),
  agentService: () => ({
    getById: vi.fn(async () => null),
  }),
  companyService: () => ({
    getById: mockCompanyGetById,
  }),
  documentAnnotationService: () => ({ remapOpenThreadsForDocument: async () => [] }),
  documentService: () => ({
    getIssueDocumentPayload: vi.fn(async () => ({})),
  }),
  executionWorkspaceService: () => ({
    getById: vi.fn(async () => null),
  }),
  feedbackService: () => ({
    listIssueVotesForUser: vi.fn(async () => []),
  }),
  goalService: () => ({
    getById: vi.fn(async () => null),
    getDefaultCompanyGoal: vi.fn(async () => null),
  }),
  heartbeatService: () => ({
    wakeup: mockWakeup,
    reportRunActivity: vi.fn(async () => undefined),
  }),
  getIssueContinuationSummaryDocument: vi.fn(async () => null),
  instanceSettingsService: () => ({
    get: vi.fn(async () => ({
      id: "instance-settings-1",
      general: {
        censorUsernameInLogs: false,
        feedbackDataSharingPreference: "prompt",
      },
    })),
    listCompanyIds: vi.fn(async () => ["company-1"]),
  }),
  approvalService: () => ({}),
  issueApprovalService: () => ({}),
  issueRecoveryActionService: () => ({
    getActiveForIssue: vi.fn(async () => null),
    listActiveForIssues: vi.fn(async () => new Map()),
  }),
  issueReferenceService: () => ({
    deleteDocumentSource: async () => undefined,
    diffIssueReferenceSummary: () => ({
      addedReferencedIssues: [],
      removedReferencedIssues: [],
      currentReferencedIssues: [],
    }),
    emptySummary: () => ({ outbound: [], inbound: [] }),
    listIssueReferenceSummary: async () => ({ outbound: [], inbound: [] }),
    syncComment: async () => undefined,
    syncDocument: async () => undefined,
    syncIssue: async () => undefined,
  }),
  issueThreadInteractionService: () => ({
    listForIssue: vi.fn(async () => []),
    expireRequestConfirmationsSupersededByComment: vi.fn(async () => []),
    expireStaleRequestConfirmationsForIssueDocument: vi.fn(async () => []),
  }),
  issueService: () => mockIssueService,
  logActivity: mockLogActivity,
  projectService: () => ({
    getById: vi.fn(async () => null),
    listByIds: vi.fn(async () => []),
  }),
  routineService: () => ({
    syncRunStatusForIssue: vi.fn(async () => undefined),
  }),
  workProductService: () => ({
    listForIssue: vi.fn(async () => []),
  }),
}));

function makeIssue(id: string, status: string, assigneeAgentId: string | null = null) {
  return {
    id,
    companyId: "company-1",
    identifier: "PAP-100",
    title: "Test issue",
    description: null,
    status,
    priority: "medium",
    parentId: null,
    assigneeAgentId,
    assigneeUserId: null,
    createdByAgentId: null,
    createdByUserId: "user-1",
    executionWorkspaceId: null,
    labels: [],
    labelIds: [],
  };
}

async function createUserApp() {
  const [{ issueRoutes }, { errorHandler }] = await Promise.all([
    vi.importActual<typeof import("../routes/issues.js")>("../routes/issues.js"),
    vi.importActual<typeof import("../middleware/index.js")>("../middleware/index.js"),
  ]);
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    (req as any).actor = {
      type: "board",
      userId: "user-1",
      companyIds: ["company-1"],
      source: "local_implicit",
      isInstanceAdmin: false,
    };
    next();
  });
  app.use("/api", issueRoutes({} as any, {} as any));
  app.use(errorHandler);
  return app;
}

async function createAgentApp() {
  const [{ issueRoutes }, { errorHandler }] = await Promise.all([
    vi.importActual<typeof import("../routes/issues.js")>("../routes/issues.js"),
    vi.importActual<typeof import("../middleware/index.js")>("../middleware/index.js"),
  ]);
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    (req as any).actor = {
      type: "agent",
      agentId,
      companyId: "company-1",
      companyIds: ["company-1"],
      source: "api_key",
      isInstanceAdmin: false,
    };
    next();
  });
  app.use("/api", issueRoutes({} as any, {} as any));
  app.use(errorHandler);
  return app;
}

describe("per-company safety gate switch on issue create", () => {
  const assigneeAgentId = "22222222-2222-4222-8222-222222222222";

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(evaluateAndGate).mockResolvedValue({ gated: false } as any);
    mockIssueService.getById.mockResolvedValue(null);
    mockIssueService.getRelationSummaries.mockResolvedValue({ blockedBy: [], blocks: [] });
    mockIssueService.listWakeableBlockedDependents.mockResolvedValue([]);
    mockIssueService.getWakeableParentAfterChildCompletion.mockResolvedValue(null);
    mockIssueService.create.mockImplementation(async (_companyId: string, data: Record<string, unknown>) =>
      makeIssue("issue-1", String(data.status ?? "backlog"), assigneeAgentId));
    mockIssueService.update.mockImplementation(async (_id: string, data: Record<string, unknown>) =>
      makeIssue("issue-1", String(data.status ?? "todo"), assigneeAgentId));
  });

  it("skips the safety gate and the backlog hold when the company has it switched off", async () => {
    mockCompanyGetById.mockResolvedValue({ id: "company-1", safetyGateEnabled: false, attachmentMaxBytes: 10485760 });

    const res = await request(await createUserApp())
      .post("/api/companies/company-1/issues")
      .send({ title: "New site: Sample Commons", description: "https://example.com", status: "todo" });

    expect(res.status).toBe(201);
    expect(evaluateAndGate).not.toHaveBeenCalled();
    expect(mockIssueService.create).toHaveBeenCalledWith("company-1", expect.objectContaining({ status: "todo" }));
    expect(mockIssueService.update).not.toHaveBeenCalled();
    expect(mockWakeup).toHaveBeenCalledWith(assigneeAgentId, expect.objectContaining({ reason: "issue_assigned" }));
  });

  it("still gates when the company has it switched on", async () => {
    mockCompanyGetById.mockResolvedValue({ id: "company-1", safetyGateEnabled: true, attachmentMaxBytes: 10485760 });

    const res = await request(await createUserApp())
      .post("/api/companies/company-1/issues")
      .send({ title: "Change the pool hours", status: "todo" });

    expect(res.status).toBe(201);
    expect(evaluateAndGate).toHaveBeenCalledTimes(1);
    expect(mockIssueService.create).toHaveBeenCalledWith("company-1", expect.objectContaining({ status: "backlog" }));
  });

  it("keeps gating when the company record is missing", async () => {
    mockCompanyGetById.mockResolvedValue(null);

    const res = await request(await createUserApp())
      .post("/api/companies/company-1/issues")
      .send({ title: "Change the pool hours", status: "todo" });

    expect(res.status).toBe(201);
    expect(evaluateAndGate).toHaveBeenCalledTimes(1);
  });
});
