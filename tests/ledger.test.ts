import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CompanyLedger } from "../src/ledger.js";

test("ledger persists tasks, approvals and append-only decisions", async () => {
  const dir = await mkdtemp(join(tmpdir(), "company-ledger-"));
  try {
    const path = join(dir, "state.json");
    const ledger = new CompanyLedger(path);
    const task = await ledger.createTask({ department: "product-research", title: "Validate demand", description: "Research public evidence" });
    const approval = await ledger.requestApproval({ action: "publish_listing", reason: "Release review" });
    assert.equal(approval.status, "pending");
    await ledger.decideApproval(approval.id, "approved");
    await assert.rejects(() => ledger.decideApproval(approval.id, "rejected"), /final/);
    const reopened = new CompanyLedger(path);
    const state = await reopened.snapshot();
    assert.equal(state.tasks[0].id, task.id);
    assert.equal(state.approvals[0].status, "approved");
    assert.equal(state.audit.length, 3);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("unknown approval IDs are rejected", async () => {
  const dir = await mkdtemp(join(tmpdir(), "company-ledger-"));
  try {
    const ledger = new CompanyLedger(join(dir, "state.json"));
    await assert.rejects(() => ledger.decideApproval("missing", "approved"), /not found/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("concurrent writes through one ledger instance are serialized", async () => {
  const dir = await mkdtemp(join(tmpdir(), "company-ledger-"));
  try {
    const ledger = new CompanyLedger(join(dir, "state.json"));
    await Promise.all(Array.from({ length: 12 }, (_, index) =>
      ledger.createTask({ department: "operations", title: `Task ${index}`, description: "Concurrency check" })
    ));
    const state = await ledger.snapshot();
    assert.equal(state.tasks.length, 12);
    assert.equal(state.audit.length, 12);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});


test("free usage reservations enforce request and unit quotas", async () => {
  const dir = await mkdtemp(join(tmpdir(), "company-ledger-"));
  try {
    const path = join(dir, "state.json");
    const ledger = new CompanyLedger(path);
    await ledger.reserveFreeUsage({
      provider: "test-provider", model: "free-model", requestUnits: 40,
      costUsd: 0, dailyRequestLimit: 2, dailyUnitLimit: 100
    });
    await ledger.reserveFreeUsage({
      provider: "test-provider", model: "free-model", requestUnits: 50,
      costUsd: 0, dailyRequestLimit: 2, dailyUnitLimit: 100
    });
    await assert.rejects(() => ledger.reserveFreeUsage({
      provider: "test-provider", model: "free-model", requestUnits: 1,
      costUsd: 0, dailyRequestLimit: 2, dailyUnitLimit: 100
    }), /request quota/);
    const reopened = new CompanyLedger(path);
    const state = await reopened.snapshot();
    assert.equal(state.usage.length, 2);
    assert.equal(state.usage.reduce((sum, item) => sum + item.costUsd, 0), 0);
    assert.equal(state.audit.filter(item => item.kind === "usage_reserved").length, 2);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("free usage reservation rejects paid or malformed requests", async () => {
  const dir = await mkdtemp(join(tmpdir(), "company-ledger-"));
  try {
    const ledger = new CompanyLedger(join(dir, "state.json"));
    const base = {
      provider: "test-provider", model: "free-model", requestUnits: 10,
      costUsd: 0, dailyRequestLimit: 2, dailyUnitLimit: 100
    };
    await assert.rejects(() => ledger.reserveFreeUsage({ ...base, costUsd: 0.001 }), /zero-cost policy/);
    await assert.rejects(() => ledger.reserveFreeUsage({ ...base, requestUnits: 0 }), /positive integer/);
    assert.equal((await ledger.snapshot()).usage.length, 0);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("concurrent reservations cannot oversubscribe one ledger instance", async () => {
  const dir = await mkdtemp(join(tmpdir(), "company-ledger-"));
  try {
    const ledger = new CompanyLedger(join(dir, "state.json"));
    const input = {
      provider: "test-provider", model: "free-model", requestUnits: 10,
      costUsd: 0, dailyRequestLimit: 1, dailyUnitLimit: 10
    };
    const results = await Promise.allSettled([
      ledger.reserveFreeUsage(input),
      ledger.reserveFreeUsage(input)
    ]);
    assert.equal(results.filter(result => result.status === "fulfilled").length, 1);
    assert.equal(results.filter(result => result.status === "rejected").length, 1);
    assert.equal((await ledger.snapshot()).usage.length, 1);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
