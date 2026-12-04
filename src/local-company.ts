import type { CompanyEngine, DepartmentWorker } from "./engine.js";
import type { DepartmentRoutes } from "./department-workers.js";
import { createDepartmentWorkers } from "./department-workers.js";
import { LocalLlamaCppClient } from "./providers/llama-cpp-local.js";

export interface LocalCompanyModel {
  id: string;
  baseUrl: string;
  enabled: boolean;
  maxOutputTokens?: number;
  timeoutMs?: number;
}

/** Creates and registers model-backed department workers. All endpoints must be loopback-only. */
export function registerLocalDepartmentWorkers(
  engine: CompanyEngine,
  routes: DepartmentRoutes,
  models: LocalCompanyModel[]
): DepartmentWorker[] {
  const clients: Record<string, LocalLlamaCppClient> = {};
  for (const model of models) {
    if (clients[model.id]) throw new Error(`Duplicate local model id: ${model.id}`);
    clients[model.id] = new LocalLlamaCppClient({
      enabled: model.enabled,
      baseUrl: model.baseUrl,
      model: model.id,
      maxOutputTokens: model.maxOutputTokens ?? 512,
      timeoutMs: model.timeoutMs ?? 120_000
    });
  }

  const workers = createDepartmentWorkers(routes, clients);
  for (const worker of workers) engine.registerWorker(worker);
  return workers;
}
