import test from "node:test";
import assert from "node:assert/strict";
import { CompanyEngine } from "../src/engine.js";
import { registerLocalDepartmentWorkers } from "../src/local-company.js";

const routes = {
  "ceo-office": { primary: "general", taskProfile: "planning" },
  "software-engineering": { primary: "coder", taskProfile: "code" },
  "marketing-growth": { primary: "small", taskProfile: "drafting" }
};

test("registers all configured departments against their local model aliases", () => {
  const engine = new CompanyEngine();
  const workers = registerLocalDepartmentWorkers(engine, routes, [
    { id: "general", baseUrl: "http://127.0.0.1:8081", enabled: false },
    { id: "coder", baseUrl: "http://127.0.0.1:8082", enabled: false },
    { id: "small", baseUrl: "http://127.0.0.1:8083", enabled: false }
  ]);
  assert.equal(workers.length, 3);
});

test("fails closed if a department references a missing model", () => {
  const engine = new CompanyEngine();
  assert.throws(() => registerLocalDepartmentWorkers(engine, {
    "ceo-office": { primary: "not-installed", taskProfile: "planning" }
  }, []), /No local model client registered/);
});

test("rejects duplicate local model ids", () => {
  const engine = new CompanyEngine();
  assert.throws(() => registerLocalDepartmentWorkers(engine, {}, [
    { id: "same", baseUrl: "http://127.0.0.1:8081", enabled: false },
    { id: "same", baseUrl: "http://127.0.0.1:8082", enabled: false }
  ]), /Duplicate local model id/);
});
