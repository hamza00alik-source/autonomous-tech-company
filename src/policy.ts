import type { ApprovalRequest, CompanyTask, RiskLevel } from "./types.js";
const approvalRequiredRisks: RiskLevel[] = ["medium", "high", "critical"];
export function requiresOwnerApproval(task: Pick<CompanyTask, "risk" | "requiresOwnerApproval">): boolean { return task.requiresOwnerApproval || approvalRequiredRisks.includes(task.risk); }
export function mayExecuteExternalAction(approval: ApprovalRequest | null): boolean { return approval?.status === "approved"; }
export function mayUseModel(candidate: { enabled: boolean; freeConfirmed: boolean; paidFallback?: boolean }): boolean { return candidate.enabled && candidate.freeConfirmed && candidate.paidFallback !== true; }
export function maySendCustomerMessage(approval: ApprovalRequest | null): boolean { return approval?.status === "approved"; }
export function mayPublish(approval: ApprovalRequest | null): boolean { return approval?.status === "approved"; }
export function maySpendMoney(approval: ApprovalRequest | null): boolean { return approval?.status === "approved"; }
export function mayProcessConfidentialData(input: { providerApprovedForConfidentialData: boolean; ownerApproved: boolean }): boolean { return input.providerApprovedForConfidentialData && input.ownerApproved; }
