import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CompanyLedger } from "../src/ledger.js";
import { GeminiFreeClient, GEMINI_FREE_MODEL } from "../src/providers/gemini.js";

const config = {
  enabled: true,
  freeTierConfirmed: true,
  billingDisabledConfirmed: true,
  apiKey: "test-secret",
  model: GEMINI_FREE_MODEL,
  dailyRequestLimit: 3,
  maxOutputTokens: 256
};

async function withLedger(run: (ledger: CompanyLedger) => Promise<void>) {
  const dir = await mkdtemp(join(tmpdir(), "gemini-adapter-"));
  try {
    await run(new CompanyLedger(join(dir, "ledger.json")));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

test("Gemini adapter reserves usage and parses a successful text response", async () => {
  await withLedger(async ledger => {
    let called = false;
    const client = new GeminiFreeClient(config, ledger, async (url, init) => {
      called = true;
      assert.equal(String(url), `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_FREE_MODEL}:generateContent`);
      assert.equal((init?.headers as Record<string, string>)["x-goog-api-key"], "test-secret");
      const body = JSON.parse(String(init?.body));
      assert.equal(body.contents[0].parts[0].text, "Summarize public documentation");
      assert.equal(body.tools, undefined);
      return new Response(JSON.stringify({
        candidates: [{ content: { parts: [{ text: "Summary complete." }] } }],
        usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 4, totalTokenCount: 14 }
      }), { status: 200, headers: { "content-type": "application/json" } });
    });
    const result = await client.generate("Summarize public documentation", { dataClass: "public" });
    assert.equal(called, true);
    assert.equal(result.text, "Summary complete.");
    assert.equal(result.usage.totalTokens, 14);
    const state = await ledger.snapshot();
    assert.equal(state.usage.length, 1);
    assert.equal(state.usage[0].costUsd, 0);
  });
});

test("Gemini adapter refuses disabled, unconfirmed, and non-allowlisted configurations", async () => {
  await withLedger(async ledger => {
    const noCall = async () => { throw new Error("network must not be called"); };
    await assert.rejects(
      () => new GeminiFreeClient({ ...config, enabled: false }, ledger, noCall).generate("hello", { dataClass: "public" }),
      /disabled/
    );
    await assert.rejects(
      () => new GeminiFreeClient({ ...config, billingDisabledConfirmed: false }, ledger, noCall).generate("hello", { dataClass: "public" }),
      /no-billing/
    );
    await assert.rejects(
      () => new GeminiFreeClient({ ...config, model: "some-paid-model" }, ledger, noCall).generate("hello", { dataClass: "public" }),
      /allowlist/
    );
    assert.equal((await ledger.snapshot()).usage.length, 0);
  });
});

test("Gemini adapter rejects confidential and oversized prompts before reservation", async () => {
  await withLedger(async ledger => {
    const noCall = async () => { throw new Error("network must not be called"); };
    const client = new GeminiFreeClient(config, ledger, noCall);
    await assert.rejects(
      () => client.generate("private customer data", { dataClass: "confidential" as "public" }),
      /Only public or non-confidential/
    );
    await assert.rejects(
      () => client.generate("x".repeat(12_001), { dataClass: "public" }),
      /12,000-character/
    );
    assert.equal((await ledger.snapshot()).usage.length, 0);
  });
});

test("Gemini adapter stops on HTTP errors without retry or paid fallback", async () => {
  await withLedger(async ledger => {
    let calls = 0;
    const client = new GeminiFreeClient(config, ledger, async () => {
      calls += 1;
      return new Response("do not expose this response", { status: 429 });
    });
    await assert.rejects(
      () => client.generate("public test prompt", { dataClass: "public" }),
      /HTTP 429; no retry or paid fallback/
    );
    assert.equal(calls, 1);
    assert.equal((await ledger.snapshot()).usage.length, 1);
  });
});

test("Gemini adapter does not call the provider after local quota is exhausted", async () => {
  await withLedger(async ledger => {
    let calls = 0;
    const client = new GeminiFreeClient({ ...config, dailyRequestLimit: 1 }, ledger, async () => {
      calls += 1;
      return new Response(JSON.stringify({
        candidates: [{ content: { parts: [{ text: "ok" }] } }]
      }), { status: 200 });
    });
    await client.generate("first", { dataClass: "public" });
    await assert.rejects(
      () => client.generate("second", { dataClass: "public" }),
      /request quota/
    );
    assert.equal(calls, 1);
  });
});


test("Gemini adapter rejects oversized system instructions before reservation", async () => {
  await withLedger(async ledger => {
    const noCall = async () => { throw new Error("network must not be called"); };
    const client = new GeminiFreeClient(config, ledger, noCall);
    await assert.rejects(
      () => client.generate("public prompt", {
        dataClass: "public",
        systemInstruction: "x".repeat(4_001)
      }),
      /System instruction exceeds/
    );
    assert.equal((await ledger.snapshot()).usage.length, 0);
  });
});
