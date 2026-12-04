import test from "node:test";
import assert from "node:assert/strict";
import { searchPublicSources } from "../src/public-research.js";

test("public research rejects too-short queries", async () => {
  await assert.rejects(() => searchPublicSources("AI"), /at least 3 characters/);
});

test("public research caps and normalizes query length", async () => {
  // The provider call is deliberately not made in this test: stub fetch with
  // rejected responses and verify the adapter returns safe warnings/results.
  const original = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error("offline"); };
  try {
    const result = await searchPublicSources("  " + "product demand ".repeat(30));
    assert.ok(result.query.length <= 180);
    assert.deepEqual(result.sources, []);
    assert.equal(result.warnings.length, 4);
  } finally {
    globalThis.fetch = original;
  }
});
