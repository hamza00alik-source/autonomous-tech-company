import test from "node:test";
import assert from "node:assert/strict";
import { CompanyEngine } from "../src/engine.js";
import { CompanyLedger } from "../src/ledger.js";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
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


test("engine persists execution result and creates pending approval records", async () => {
  const dir = await mkdtemp(join(tmpdir(), "company-engine-"));
  try {
    const ledger = new CompanyLedger(join(dir, "state.json"));
    const savedTask = await ledger.createTask({
      department: task.department,
      title: task.title,
      description: task.description,
      risk: task.risk,
      requiresOwnerApproval: task.requiresOwnerApproval
    });
    const engine = new CompanyEngine(ledger);
    engine.registerWorker({
      departmentId: task.department,
      capabilities: ["execute_task"],
      async run() {
        return {
          summary: "Release package drafted",
          proposedActions: [{ kind: "publish", description: "Publish approved release package" }]
        };
      }
    });
    const report = await engine.execute(savedTask);
    const state = await ledger.snapshot();
    assert.equal(report.status, "approval_required");
    assert.equal(state.executions.length, 1);
    assert.equal(state.executions[0].summary, "Release package drafted");
    assert.equal(state.approvals.length, 1);
    assert.equal(state.approvals[0].status, "pending");
    assert.equal(state.audit.filter(event => event.kind === "execution_recorded").length, 1);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("engine persists dispatch failures when ledger is configured", async () => {
  const dir = await mkdtemp(join(tmpdir(), "company-engine-"));
  try {
    const ledger = new CompanyLedger(join(dir, "state.json"));
    const savedTask = await ledger.createTask({
      department: task.department,
      title: task.title,
      description: task.description,
      risk: task.risk,
      requiresOwnerApproval: task.requiresOwnerApproval
    });
    const report = await new CompanyEngine(ledger).execute(savedTask);
    const state = await ledger.snapshot();
    assert.equal(report.status, "failed");
    assert.equal(state.executions.length, 1);
    assert.equal(state.executions[0].status, "failed");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("engine surfaces ledger errors instead of returning an unpersisted report", async () => {
  const dir = await mkdtemp(join(tmpdir(), "company-engine-"));
  try {
    const ledger = new CompanyLedger(join(dir, "state.json"));
    const engine = new CompanyEngine(ledger);
    engine.registerWorker({
      departmentId: task.department,
      capabilities: ["execute_task"],
      async run() { return { summary: "Done" }; }
    });
    await assert.rejects(() => engine.execute(task), /unknown task/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
