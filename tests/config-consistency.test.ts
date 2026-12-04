import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const departments = JSON.parse(readFileSync(new URL("../config/departments.json", import.meta.url), "utf8")) as {
  departments: Array<{ id: string }>;
};
const routing = JSON.parse(readFileSync(new URL("../config/department-model-routing.json", import.meta.url), "utf8")) as {
  routes: Record<string, { primary: string; taskProfile: string }>;
};
const models = JSON.parse(readFileSync(new URL("../config/local-models.json", import.meta.url), "utf8")) as {
  models: Array<{ id: string; defaultEnabled: boolean; ggufRepository: string; ggufFile: string }>;
};

test("all declared departments have exactly one model route", () => {
  const ids = departments.departments.map(department => department.id).sort();
  assert.equal(ids.length, 13);
  assert.deepEqual(Object.keys(routing.routes).sort(), ids);
});

test("every department route references a catalogued model", () => {
  const modelIds = new Set(models.models.map(model => model.id));
  for (const [departmentId, route] of Object.entries(routing.routes)) {
    assert.ok(modelIds.has(route.primary), `${departmentId} references unknown model ${route.primary}`);
  }
});

test("all model downloads have explicit GGUF sources and remain disabled by default", () => {
  assert.equal(models.models.length, 3);
  for (const model of models.models) {
    assert.match(model.ggufRepository, /^https:\/\/huggingface\.co\//);
    assert.match(model.ggufFile, /\.gguf$/);
    assert.equal(model.defaultEnabled, false);
  }
});
