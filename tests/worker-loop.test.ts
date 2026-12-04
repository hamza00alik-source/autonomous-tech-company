import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CompanyEngine } from "../src/engine.js";
import { CompanyLedger } from "../src/ledger.js";
import { LocalWorkerLoop } from "../src/worker-loop.js";

test("worker loop dispatches persisted tasks once and leaves drafts in the ledger", async () => {
  const dir = await mkdtemp(join(tmpdir(), "aiit-worker-loop-"));
  try {
    const ledger = new CompanyLedger(join(dir, "ledger.json"));
    await ledger.createTask({ department: "ops", title: "First task", description: "Run internal work", risk: "low", requiresOwnerApproval: false });
    const engine = new CompanyEngine(ledger);
    engine.registerWorker({ departmentId: "ops", capabilities: ["execute_task"], async run(task) { return { summary: "Drafted: " + task.title }; } });
    const loop = new LocalWorkerLoop(engine, ledger);
    assert.equal(await loop.tick(), 1);
    assert.equal(await loop.tick(), 0);
    const state = await ledger.snapshot();
    assert.equal(state.executions.length, 1);
    assert.equal(state.executions[0].summary, "Drafted: First task");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("worker loop does not dispatch the same task concurrently", async () => {
  const dir = await mkdtemp(join(tmpdir(), "aiit-worker-race-"));
  try {
    const ledger = new CompanyLedger(join(dir, "ledger.json"));
    await ledger.createTask({ department: "ops", title: "Slow task", description: "Test lock", risk: "low", requiresOwnerApproval: false });
    const engine = new CompanyEngine(ledger);
    let calls = 0;
    engine.registerWorker({ departmentId: "ops", capabilities: ["execute_task"], async run() { calls += 1; await new Promise(resolve => setTimeout(resolve, 20)); return { summary: "done" }; } });
    const loop = new LocalWorkerLoop(engine, ledger);
    const results = await Promise.all([loop.tick(), loop.tick()]);
    assert.equal(results.reduce((a, b) => a + b, 0), 1);
    assert.equal(calls, 1);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
