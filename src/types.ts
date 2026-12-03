export type ApprovalStatus = "pending" | "approved" | "rejected";
export type RiskLevel = "low" | "medium" | "high" | "critical";
export interface CompanyTask { id: string; department: string; title: string; description: string; risk: RiskLevel; requiresOwnerApproval: boolean; }
export interface ApprovalRequest { id: string; action: string; reason: string; status: ApprovalStatus; }
export interface ModelCandidate { provider: string; model: string; baseUrl: string; freeConfirmed: boolean; enabled: boolean; }
