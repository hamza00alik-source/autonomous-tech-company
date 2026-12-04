import test from "node:test";
import assert from "node:assert/strict";
import { createDepartmentWorkers } from "../src/department-workers.js";
import type { LocalLlamaCppClient } from "../src/providers/llama-cpp-local.js";

const fakeClient = {
  async generate(prompt: string, options: { dataClass: string; systemInstruction?: string }) {
    assert.match(prompt, /Task title: Test task/);
    assert.equal(options.dataClass, "non_confidential");
    return { text: "Draft result", model: "fake-local", usage: { promptTokens: 1, outputTokens: 2, totalTokens: 3 } };
  }
} as unknown as LocalLlamaCppClient;

test("factory creates one worker per department route", () => {
  const workers = createDepartmentWorkers({
    "ceo-office": { primary: "general", taskProfile: "planning" },
    "software-engineering": { primary: "coder", taskProfile: "code" }
  }, { general: fakeClient, coder: fakeClient });
  assert.deepEqual(workers.map(worker => worker.departmentId), ["ceo-office", "software-engineering"]);
});

test("worker routes a task to its local model and returns draft metadata", async () => {
  const [worker] = createDepartmentWorkers({
    "product-research": { primary: "general", taskProfile: "evidence" }
  }, { general: fakeClient });
  const result = await worker.run({
    id: "task-1", department: "product-research", title: "Test task",
    description: "Public information only", risk: "low", requiresOwnerApproval: false
  });
  assert.equal(result.summary, "Draft result");
  assert.equal(result.artifacts?.["execution-mode"], "local-cpu-draft-only");
});

test("factory fails closed when a routed model client is missing", () => {
  assert.throws(() => createDepartmentWorkers({
    "ceo-office": { primary: "missing", taskProfile: "planning" }
  }, {}), /No local model client registered/);
});
