import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { randomUUID } from "node:crypto";
import type { ApprovalRequest, ApprovalStatus, CompanyTask, ExecutionRecord, RiskLevel, UsageReservation } from "./types.js";

export interface AuditEvent {
  id: string;
  at: string;
  kind: "task_created" | "approval_requested" | "approval_decided" | "execution_recorded" | "usage_reserved";
  recordId: string;
  detail: string;
}

interface LedgerState {
  version: 1;
  tasks: CompanyTask[];
  approvals: ApprovalRequest[];
  executions: ExecutionRecord[];
  usage: UsageReservation[];
  audit: AuditEvent[];
}

const emptyState = (): LedgerState => ({ version: 1, tasks: [], approvals: [], executions: [], usage: [], audit: [] });

async function load(path: string): Promise<LedgerState> {
  try {
    const raw = await readFile(path, "utf8");
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || (parsed as LedgerState).version !== 1) {
      throw new Error("Unsupported or invalid ledger format");
    }
    const state = parsed as LedgerState;
    if (!Array.isArray(state.tasks) || !Array.isArray(state.approvals) || !Array.isArray(state.audit)) throw new Error("Invalid ledger collections");
    // Version 1 ledgers created before execution history are upgraded in memory.
    if (!Array.isArray(state.executions)) state.executions = [];
    if (!Array.isArray(state.usage)) state.usage = [];
    return state;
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

  async recordExecution(input: Omit<ExecutionRecord, "id" | "completedAt">): Promise<ExecutionRecord> {
    return this.transact(state => {
      if (!state.tasks.some(task => task.id === input.taskId)) throw new Error("Cannot record execution for an unknown task");
      const record: ExecutionRecord = { ...input, id: randomUUID(), completedAt: new Date().toISOString() };
      state.executions.push(record);
      for (const action of record.pendingApprovals) {
        const approval: ApprovalRequest = {
          id: randomUUID(),
          action: action.kind,
          reason: action.description,
          status: "pending"
        };
        state.approvals.push(approval);
        state.audit.push(event("approval_requested", approval.id, approval.action));
      }
      state.audit.push(event("execution_recorded", record.id, `${record.taskId}:${record.status}`));
      return record;
    });
  }

  /**
   * Atomically reserve free-tier usage before a provider call. Reservations are
   * intentionally conservative: failed API attempts still consume the local
   * allowance so concurrent workers cannot oversubscribe a published quota.
   */
  async reserveFreeUsage(input: {
    provider: string;
    model: string;
    requestUnits: number;
    costUsd: number;
    dailyRequestLimit: number;
    dailyUnitLimit: number;
  }): Promise<UsageReservation> {
    return this.transact(state => {
      if (!input.provider.trim() || !input.model.trim()) throw new Error("Provider and model are required");
      if (!Number.isSafeInteger(input.requestUnits) || input.requestUnits <= 0) throw new Error("requestUnits must be a positive integer");
      if (!Number.isSafeInteger(input.dailyRequestLimit) || input.dailyRequestLimit <= 0) throw new Error("dailyRequestLimit must be a positive integer");
      if (!Number.isSafeInteger(input.dailyUnitLimit) || input.dailyUnitLimit <= 0) throw new Error("dailyUnitLimit must be a positive integer");
      if (input.costUsd !== 0) throw new Error("Paid usage is blocked by the zero-cost policy");

      const reservedAt = new Date().toISOString();
      const day = reservedAt.slice(0, 10);
      const sameModelToday = state.usage.filter(item =>
        item.provider === input.provider && item.model === input.model && item.reservedAt.slice(0, 10) === day
      );
      const usedUnits = sameModelToday.reduce((total, item) => total + item.requestUnits, 0);
      if (sameModelToday.length + 1 > input.dailyRequestLimit) throw new Error("Daily free request quota would be exceeded");
      if (usedUnits + input.requestUnits > input.dailyUnitLimit) throw new Error("Daily free usage-unit quota would be exceeded");

      const reservation: UsageReservation = {
        id: randomUUID(),
        provider: input.provider,
        model: input.model,
        requestUnits: input.requestUnits,
        costUsd: 0,
        reservedAt
      };
      state.usage.push(reservation);
      state.audit.push(event("usage_reserved", reservation.id, `${input.provider}/${input.model}:${input.requestUnits}`));
      return reservation;
    });
  }

  async snapshot(): Promise<{ tasks: CompanyTask[]; approvals: ApprovalRequest[]; executions: ExecutionRecord[]; usage: UsageReservation[]; audit: AuditEvent[] }> {
    await this.writeQueue;
    const state = await load(this.path);
    return { tasks: state.tasks, approvals: state.approvals, executions: state.executions, usage: state.usage, audit: state.audit };
  }
}
