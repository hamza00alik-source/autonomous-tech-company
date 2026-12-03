export type ApprovalStatus = "pending" | "approved" | "rejected";
export type RiskLevel = "low" | "medium" | "high" | "critical";
export interface CompanyTask { id: string; department: string; title: string; description: string; risk: RiskLevel; requiresOwnerApproval: boolean; }
export interface ApprovalRequest { id: string; action: string; reason: string; status: ApprovalStatus; }
export type ExecutionStatus = "completed" | "approval_required" | "failed";
export interface PendingAction { kind: "publish" | "send_message" | "spend_money" | "change_production"; description: string; }
export interface ExecutionRecord {
  id: string;
  taskId: string;
  departmentId: string;
  status: ExecutionStatus;
  summary: string;
  artifacts: Record<string, string>;
  pendingApprovals: PendingAction[];
  completedAt: string;
}
export interface ModelCandidate { provider: string; model: string; baseUrl: string; freeConfirmed: boolean; enabled: boolean; }

export interface UsageReservation {
  id: string;
  provider: string;
  model: string;
  requestUnits: number;
  costUsd: number;
  reservedAt: string;
}
