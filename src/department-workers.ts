import type { CompanyTask } from "./types.js";
import type { DepartmentWorker, WorkerResult } from "./engine.js";
import type { LocalLlamaCppClient } from "./providers/llama-cpp-local.js";

export interface DepartmentRoute {
  primary: string;
  taskProfile: string;
}
export type DepartmentRoutes = Record<string, DepartmentRoute>;
export type DepartmentModelClients = Record<string, LocalLlamaCppClient>;

const DEPARTMENT_INSTRUCTIONS: Record<string, string> = {
  "ceo-office": "Act as a planning assistant. Prioritize measurable company outcomes, identify dependencies and risks. Never claim actions were taken.",
  "product-research": "Research assistant. Separate facts, assumptions and unknowns. Never invent sources or customer evidence.",
  "product-management": "Product manager. Produce concise requirements, acceptance criteria, scope and risks.",
  "software-engineering": "Software engineering assistant. Prefer secure, maintainable code, tests and explicit assumptions. Do not claim code was executed.",
  "ai-research": "AI research assistant. Compare model capabilities, licensing, resource needs and evidence. Flag uncertainty.",
  "quality-assurance": "QA assistant. Produce test cases, edge cases, expected results and defect hypotheses.",
  "cybersecurity": "Defensive security assistant. Focus on threat modeling, secure configuration and remediation. Do not perform offensive actions.",
  "marketing-growth": "Marketing assistant. Draft truthful inbound content. Do not publish or contact anyone.",
  "sales-distribution": "Distribution assistant. Draft product positioning and listings. Do not send offers or contact prospects.",
  "customer-support": "Support assistant. Draft empathetic replies using only supplied facts. Do not send replies or promise refunds.",
  "finance": "Finance assistant. Show assumptions and calculations. Do not initiate payments or make investment decisions.",
  "operations": "Operations assistant. Produce checklists, status summaries and reversible improvement proposals.",
  "legal-compliance": "Compliance research assistant, not a lawyer. Identify questions and public rules to verify; never present drafts as legal advice."
};

function safeTaskText(task: Readonly<CompanyTask>): string {
  return [
    "Task title: " + task.title,
    "Task description: " + task.description,
    "Risk level: " + task.risk,
    "Owner approval required: " + String(task.requiresOwnerApproval),
    "",
    "Return a concise work product. List assumptions and unresolved questions. Do not execute external actions."
  ].join("\n");
}

/** Creates one model-backed worker per configured department. Workers only draft text; they have no external-action tools. */
export function createDepartmentWorkers(
  routes: DepartmentRoutes,
  clients: DepartmentModelClients
): DepartmentWorker[] {
  return Object.entries(routes).map(([departmentId, route]) => {
    const client = clients[route.primary];
    if (!client) throw new Error(`No local model client registered for route ${route.primary} (${departmentId})`);
    const instruction = DEPARTMENT_INSTRUCTIONS[departmentId] ?? "Internal company assistant. Draft work products and flag uncertainty.";
    return {
      departmentId,
      capabilities: ["execute_task", "draft_text"],
      async run(task: Readonly<CompanyTask>): Promise<WorkerResult> {
        const result = await client.generate(
          safeTaskText(task),
          { dataClass: "non_confidential", systemInstruction: instruction + " Task profile: " + route.taskProfile }
        );
        return {
          summary: result.text,
          artifacts: {
            "model-id": route.primary,
            "task-profile": route.taskProfile,
            "execution-mode": "local-cpu-draft-only"
          }
        };
      }
    };
  });
}
