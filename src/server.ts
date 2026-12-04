import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { CompanyEngine } from "./engine.js";
import { CompanyLedger } from "./ledger.js";
import { registerLocalDepartmentWorkers, type LocalCompanyModel } from "./local-company.js";
import type { DepartmentRoutes } from "./department-workers.js";
import type { RiskLevel } from "./types.js";
import { searchPublicSources } from "./public-research.js";
import { LocalWorkerLoop } from "./worker-loop.js";

const MAX_BODY = 16_384;
const HOST = process.env.AIIT_HOST ?? "127.0.0.1";
const PORT = Number(process.env.AIIT_PORT ?? "8787");
const OWNER_TOKEN = process.env.AIIT_OWNER_TOKEN ?? "";
const ledger = new CompanyLedger(process.env.AIIT_LEDGER_PATH ?? "./data/company-ledger.json");
const engine = new CompanyEngine(ledger);
const workerLoop = new LocalWorkerLoop(engine, ledger);
let workersReady = false;

async function configureWorkers(): Promise<void> {
  if (process.env.AIIT_LOCAL_WORKERS_ENABLED !== "true") return;
  const routesFile = JSON.parse(await readFile(resolve("config/department-model-routing.json"), "utf8")) as { routes: DepartmentRoutes };
  const endpoints = JSON.parse(process.env.AIIT_MODEL_ENDPOINTS ?? "{}") as Record<string, string>;
  const modelIds = [...new Set(Object.values(routesFile.routes).map(route => route.primary))];
  const models: LocalCompanyModel[] = modelIds.filter(id => Boolean(endpoints[id])).map(id => ({
    id, baseUrl: endpoints[id], enabled: true, maxOutputTokens: 512, timeoutMs: 120_000
  }));
  if (models.length === 0) throw new Error("No local model endpoints configured; workers remain disabled.");
  registerLocalDepartmentWorkers(engine, routesFile.routes, models);
  workersReady = true;
}

function send(res: ServerResponse, status: number, value: unknown): void {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" });
  res.end(JSON.stringify(value));
}

async function body(req: IncomingMessage): Promise<Record<string, unknown>> {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk.toString();
    if (Buffer.byteLength(raw) > MAX_BODY) throw new Error("Request body exceeds 16 KB.");
  }
  const parsed: unknown = raw ? JSON.parse(raw) : {};
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Expected a JSON object.");
  return parsed as Record<string, unknown>;
}

function localOriginAllowed(req: IncomingMessage): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const url = new URL(origin);
    return ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  } catch { return false; }
}

function ownerAuthorized(req: IncomingMessage): boolean {
  return OWNER_TOKEN.length >= 24 && req.headers.authorization === "Bearer " + OWNER_TOKEN;
}

async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (!localOriginAllowed(req)) return send(res, 403, { error: "Cross-origin requests are blocked." });
  const url = new URL(req.url ?? "/", "http://127.0.0.1");
  if (req.method === "GET" && url.pathname === "/health") {
    return send(res, 200, { status: "ok", mode: "local-only", workersReady, workerCount: workersReady ? 13 : 0, externalActionsEnabled: false, paidFallback: false });
  }
  if (req.method === "GET" && url.pathname === "/company/summary") {
    const state = await ledger.snapshot();
    return send(res, 200, {
      tasks: state.tasks.length,
      queuedTasks: state.tasks.filter(task => !state.executions.some(item => item.taskId === task.id)).length,
      localWorkersReady: workersReady,
      executions: state.executions.length,
      completed: state.executions.filter(item => item.status === "completed").length,
      failed: state.executions.filter(item => item.status === "failed").length,
      awaitingApproval: state.approvals.filter(item => item.status === "pending").length,
      verifiedRevenueUsd: 0,
      revenueNote: "No payment processor is connected; revenue remains unverified until reconciled from real transactions."
    });
  }
  if (req.method === "GET" && url.pathname === "/tasks") {
    const state = await ledger.snapshot();
    return send(res, 200, { tasks: state.tasks, executions: state.executions });
  }
  if (req.method === "GET" && url.pathname === "/queue") {
    const state = await ledger.snapshot();
    const finished = new Set(state.executions.map(item => item.taskId));
    return send(res, 200, {
      workersReady,
      queued: state.tasks.filter(task => !finished.has(task.id)),
      note: workersReady ? "Queued tasks are processed by the local worker loop." : "Tasks are safely stored; configure all local model endpoints to enable processing."
    });
  }
  if (req.method === "GET" && url.pathname === "/approvals") {
    const state = await ledger.snapshot();
    return send(res, 200, { approvals: state.approvals });
  }
  if (req.method === "GET" && url.pathname === "/audit") {
    const state = await ledger.snapshot();
    return send(res, 200, { audit: state.audit });
  }
  if (req.method === "GET" && url.pathname === "/research") {
    const query = url.searchParams.get("q") ?? "";
    try {
      const result = await searchPublicSources(query);
      return send(res, 200, { ...result, mode: "public-source-discovery", paidServicesUsed: false });
    } catch (error) {
      return send(res, 400, { error: error instanceof Error ? error.message : "Research request failed." });
    }
  }
  if (req.method === "GET" && url.pathname === "/integrations") {
    return send(res, 200, {
      social: { status: "not_connected", note: "Official OAuth app credentials and owner authorization are required." },
      storefront: { status: "not_connected", note: "No store account is connected." },
      payments: { status: "not_connected", note: "No payment processor or verified transaction feed is connected." },
      customerMessaging: { status: "disabled", note: "No outbound customer messages are sent by this API." },
      policy: "No sending or publishing before explicit owner approval; no paid fallback."
    });
  }
  if (req.method === "POST" && url.pathname === "/tasks") {
    if (!ownerAuthorized(req)) return send(res, 401, { error: "Owner token required." });
    const input = await body(req);
    const department = String(input.department ?? "");
    const title = String(input.title ?? "").trim();
    const description = String(input.description ?? "").trim();
    const risk = String(input.risk ?? "medium") as RiskLevel;
    if (!department || !title || !description || title.length > 160 || description.length > 4000 || !["low", "medium", "high", "critical"].includes(risk)) {
      return send(res, 400, { error: "Valid department, title, description and risk are required." });
    }
    const task = await ledger.createTask({ department, title, description, risk, requiresOwnerApproval: input.requiresOwnerApproval !== false });
    if (workersReady) void workerLoop.tick().catch(error => process.stderr.write("AIIT queue error: " + (error instanceof Error ? error.message : "unknown") + "\n"));
    return send(res, 201, { task, report: null, queueStatus: workersReady ? "queued" : "waiting_for_local_workers", note: "Task is stored first. When local workers run, they produce drafts only; no external action is executed." });
  }
  const approvalMatch = url.pathname.match(/^\/approvals\/([a-f0-9-]+)$/i);
  if (req.method === "POST" && approvalMatch) {
    if (!ownerAuthorized(req)) return send(res, 401, { error: "Owner token required." });
    const input = await body(req);
    const decision = input.decision;
    if (decision !== "approved" && decision !== "rejected") return send(res, 400, { error: "Decision must be approved or rejected." });
    const approval = await ledger.decideApproval(approvalMatch[1], decision);
    return send(res, 200, { approval, note: "Approval is recorded. No external action executor is connected." });
  }
  return send(res, 404, { error: "Route not found." });
}

async function main(): Promise<void> {
  if (HOST !== "127.0.0.1" && HOST !== "::1" && HOST !== "localhost") throw new Error("AIIT API must bind to loopback only.");
  if (!Number.isInteger(PORT) || PORT < 1024 || PORT > 65535) throw new Error("AIIT_PORT must be between 1024 and 65535.");
  await configureWorkers();
  if (workersReady) {
    const queueTimer = setInterval(() => {
      void workerLoop.tick().catch(error => process.stderr.write("AIIT queue error: " + (error instanceof Error ? error.message : "unknown") + "\n"));
    }, 5000);
    queueTimer.unref();
    void workerLoop.tick().catch(error => process.stderr.write("AIIT queue error: " + (error instanceof Error ? error.message : "unknown") + "\n"));
  }
  createServer((req, res) => {
    void handle(req, res).catch(error => send(res, 500, { error: error instanceof Error ? error.message : "Internal error." }));
  }).listen(PORT, HOST, () => {
    process.stdout.write("AIIT local API listening on http://" + HOST + ":" + PORT + "\n");
  });
}

void main().catch(error => {
  process.stderr.write((error instanceof Error ? error.message : "Startup failed") + "\n");
  process.exitCode = 1;
});
