import type { CompanyTask } from "./types.js";
import { requiresOwnerApproval } from "./policy.js";

export interface WorkerResult {
  summary: string;
  artifacts?: Record<string, string>;
  proposedActions?: Array<{
    kind: "publish" | "send_message" | "spend_money" | "change_production";
    description: string;
  }>;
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
  pendingApprovals: Array<{ kind: string; description: string }>;
}

const externalActionKinds = new Set(["publish", "send_message", "spend_money", "change_production"]);

/**
 * In-process coordinator only. It invokes registered worker functions;
 * it does not start background agents, call model APIs, or perform external actions.
 */
export class CompanyEngine {
  private readonly workers = new Map<string, DepartmentWorker>();

  registerWorker(worker: DepartmentWorker): void {
    if (!worker.departmentId.trim()) throw new Error("Worker departmentId is required");
    if (this.workers.has(worker.departmentId)) throw new Error(`Worker already registered for ${worker.departmentId}`);
    this.workers.set(worker.departmentId, worker);
  }

  async execute(task: CompanyTask): Promise<ExecutionReport> {
    const worker = this.workers.get(task.department);
    if (!worker) {
      return {
        taskId: task.id,
        departmentId: task.department,
        status: "failed",
        summary: "No worker is registered for this department.",
        artifacts: {},
        pendingApprovals: []
      };
    }

    if (!worker.capabilities.includes("execute_task")) {
      return {
        taskId: task.id,
        departmentId: task.department,
        status: "failed",
        summary: "Worker lacks the execute_task capability.",
        artifacts: {},
        pendingApprovals: []
      };
    }

    try {
      const result = await worker.run(Object.freeze({ ...task }));
      const pendingApprovals = (result.proposedActions ?? []).filter(action =>
        externalActionKinds.has(action.kind)
      );
      const approvalRequired = requiresOwnerApproval(task) || pendingApprovals.length > 0;

      return {
        taskId: task.id,
        departmentId: task.department,
        status: approvalRequired ? "approval_required" : "completed",
        summary: result.summary,
        artifacts: result.artifacts ?? {},
        pendingApprovals
      };
    } catch (error) {
      return {
        taskId: task.id,
        departmentId: task.department,
        status: "failed",
        summary: error instanceof Error ? error.message : "Worker failed with an unknown error.",
        artifacts: {},
        pendingApprovals: []
      };
    }
  }
}
