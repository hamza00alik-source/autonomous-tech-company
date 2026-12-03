import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { randomUUID } from "node:crypto";
import type { ApprovalRequest, ApprovalStatus, CompanyTask, RiskLevel } from "./types.js";

export interface AuditEvent {
  id: string;
  at: string;
  kind: "task_created" | "approval_requested" | "approval_decided";
  recordId: string;
  detail: string;
}

interface LedgerState {
  version: 1;
  tasks: CompanyTask[];
  approvals: ApprovalRequest[];
  audit: AuditEvent[];
}

const emptyState = (): LedgerState => ({ version: 1, tasks: [], approvals: [], audit: [] });

async function load(path: string): Promise<LedgerState> {
  try {
    const raw = await readFile(path, "utf8");
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || (parsed as LedgerState).version !== 1) {
      throw new Error("Unsupported or invalid ledger format");
    }
    return parsed as LedgerState;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return emptyState();
    throw error;
  }
}

async function save(path: string, state: LedgerState): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  const tempPath = `${path}.${randomUUID()}.tmp`;
  await writeFile(tempPath, JSON.stringify(state, null, 2) + "\n", { encoding: "utf8", flag: "wx", mode: 0o600 });
  await rename(tempPath, path);
}

function event(kind: AuditEvent["kind"], recordId: string, detail: string): AuditEvent {
  return { id: randomUUID(), at: new Date().toISOString(), kind, recordId, detail };
}

/** Local JSON ledger for development. Keep its directory private; this is not a multi-process database. */
export class CompanyLedger {
  private readonly path: string;
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(filePath = "./data/company-ledger.json") {
    this.path = resolve(filePath);
  }

  private transact<T>(change: (state: LedgerState) => T | Promise<T>): Promise<T> {
    const operation = this.writeQueue.then(async () => {
      const state = await load(this.path);
      const result = await change(state);
      await save(this.path, state);
      return result;
    });
    this.writeQueue = operation.then(() => undefined, () => undefined);
    return operation;
  }

  async createTask(input: {
    department: string;
    title: string;
    description: string;
    risk?: RiskLevel;
    requiresOwnerApproval?: boolean;
  }): Promise<CompanyTask> {
    return this.transact(state => {
    const task: CompanyTask = {
      id: randomUUID(),
      department: input.department,
      title: input.title,
      description: input.description,
      risk: input.risk ?? "medium",
      requiresOwnerApproval: input.requiresOwnerApproval ?? true
    };
    state.tasks.push(task);
    state.audit.push(event("task_created", task.id, task.title));
    return task;
    });
  }

  async requestApproval(input: { action: string; reason: string }): Promise<ApprovalRequest> {
    return this.transact(state => {
    const approval: ApprovalRequest = {
      id: randomUUID(),
      action: input.action,
      reason: input.reason,
      status: "pending"
    };
    state.approvals.push(approval);
    state.audit.push(event("approval_requested", approval.id, approval.action));
    return approval;
    });
  }

  async decideApproval(id: string, decision: Exclude<ApprovalStatus, "pending">): Promise<ApprovalRequest> {
    return this.transact(state => {
    const approval = state.approvals.find(item => item.id === id);
    if (!approval) throw new Error("Approval request not found");
    if (approval.status !== "pending") throw new Error("Approval decision is final and cannot be overwritten");
    approval.status = decision;
    state.audit.push(event("approval_decided", id, decision));
    return approval;
    });
  }

  async snapshot(): Promise<{ tasks: CompanyTask[]; approvals: ApprovalRequest[]; audit: AuditEvent[] }> {
    await this.writeQueue;
    const state = await load(this.path);
    return { tasks: state.tasks, approvals: state.approvals, audit: state.audit };
  }
}
