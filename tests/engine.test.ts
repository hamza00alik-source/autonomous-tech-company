import test from "node:test";
import assert from "node:assert/strict";
import { CompanyEngine } from "../src/engine.js";
import type { CompanyTask } from "../src/types.js";

const task: CompanyTask = {
  id: "task-1",
  department: "product-research",
  title: "Research a problem",
  description: "Use public evidence only",
  risk: "low",
  requiresOwnerApproval: false
};

test("engine routes a task to its matching worker", async () => {
  const engine = new CompanyEngine();
  engine.registerWorker({
    departmentId: "product-research",
    capabilities: ["execute_task"],
    async run(received) { return { summary: `Completed: ${received.title}`, artifacts: { note: "evidence pending" } }; }
  });
  const report = await engine.execute(task);
  assert.equal(report.status, "completed");
  assert.equal(report.departmentId, "product-research");
  assert.equal(report.artifacts.note, "evidence pending");
});

test("engine refuses unregistered departments", async () => {
  const report = await new CompanyEngine().execute(task);
  assert.equal(report.status, "failed");
});

test("engine blocks worker without explicit execute capability", async () => {
  const engine = new CompanyEngine();
  engine.registerWorker({ departmentId: "product-research", capabilities: [], async run() { throw new Error("must not run"); } });
  const report = await engine.execute(task);
  assert.equal(report.status, "failed");
  assert.match(report.summary, /lacks/);
});

test("medium risk task remains approval-gated after worker completes", async () => {
  const engine = new CompanyEngine();
  engine.registerWorker({ departmentId: "product-research", capabilities: ["execute_task"], async run() { return { summary: "Draft complete" }; } });
  const report = await engine.execute({ ...task, risk: "medium" });
  assert.equal(report.status, "approval_required");
});

test("external action proposals are queued, never executed", async () => {
  let sideEffect = false;
  const engine = new CompanyEngine();
  engine.registerWorker({
    departmentId: "product-research",
    capabilities: ["execute_task"],
    async run() {
      return { summary: "Draft listing ready", proposedActions: [{ kind: "publish", description: "Publish product listing" }] };
    }
  });
  const report = await engine.execute(task);
  assert.equal(report.status, "approval_required");
  assert.equal(report.pendingApprovals.length, 1);
  assert.equal(sideEffect, false);
});

test("duplicate department workers are rejected", () => {
  const engine = new CompanyEngine();
  const worker = { departmentId: "product-research", capabilities: ["execute_task"], async run() { return { summary: "ok" }; } };
  engine.registerWorker(worker);
  assert.throws(() => engine.registerWorker(worker), /already registered/);
});
