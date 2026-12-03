import type { CompanyTask, ExecutionRecord, PendingAction } from "./types.js";
import { CompanyLedger } from "./ledger.js";
import { requiresOwnerApproval } from "./policy.js";

export interface WorkerResult {
  summary: string;
  artifacts?: Record<string, string>;
  proposedActions?: PendingAction[];
}

export interface DepartmentWorker {
  departmentId: string;
  /** Capabilities are explicit and checked before a worker is invoked. */
  capabilities: string[];
  run(task: Readonly<CompanyTask>): Promise<WorkerResult>;
}

export interface ExecutionReport {
  taskId: string;
  departmentId: string;
  status: "completed" | "approval_required" | "failed";
  summary: string;
  artifacts: Record<string, string>;
  pendingApprovals: PendingAction[];
}

const externalActionKinds = new Set(["publish", "send_message", "spend_money", "change_production"]);

/**
 * In-process coordinator only. It invokes registered worker functions;
 * it does not start background agents, call model APIs, or perform external actions.
 */
export class CompanyEngine {
  private readonly workers = new Map<string, DepartmentWorker>();

  constructor(private readonly ledger?: CompanyLedger) {}

  private async finalize(report: ExecutionReport): Promise<ExecutionReport> {
    if (this.ledger) {
      const record: Omit<ExecutionRecord, "id" | "completedAt"> = report;
      await this.ledger.recordExecution(record);
    }
    return report;
  }

  registerWorker(worker: DepartmentWorker): void {
    if (!worker.departmentId.trim()) throw new Error("Worker departmentId is required");
    if (this.workers.has(worker.departmentId)) throw new Error(`Worker already registered for ${worker.departmentId}`);
    this.workers.set(worker.departmentId, worker);
  }

  async execute(task: CompanyTask): Promise<ExecutionReport> {
    const worker = this.workers.get(task.department);
    let report: ExecutionReport;

    if (!worker) {
      report = {
        taskId: task.id,
        departmentId: task.department,
        status: "failed",
        summary: "No worker is registered for this department.",
        artifacts: {},
        pendingApprovals: []
      };
      return this.finalize(report);
    }

    if (!worker.capabilities.includes("execute_task")) {
      report = {
        taskId: task.id,
        departmentId: task.department,
        status: "failed",
        summary: "Worker lacks the execute_task capability.",
        artifacts: {},
        pendingApprovals: []
      };
      return this.finalize(report);
    }

    try {
      const result = await worker.run(Object.freeze({ ...task }));
      const pendingApprovals = (result.proposedActions ?? []).filter(action =>
        externalActionKinds.has(action.kind)
      );
      const approvalRequired = requiresOwnerApproval(task) || pendingApprovals.length > 0;
      report = {
        taskId: task.id,
        departmentId: task.department,
        status: approvalRequired ? "approval_required" : "completed",
        summary: result.summary,
        artifacts: result.artifacts ?? {},
        pendingApprovals
      };
    } catch (error) {
      report = {
        taskId: task.id,
        departmentId: task.department,
        status: "failed",
        summary: error instanceof Error ? error.message : "Worker failed with an unknown error.",
        artifacts: {},
        pendingApprovals: []
      };
    }

    // Keep persistence outside the worker catch: a ledger failure must not be
    // misreported as a worker failure or trigger a second, misleading write.
    return this.finalize(report);
  }
}
