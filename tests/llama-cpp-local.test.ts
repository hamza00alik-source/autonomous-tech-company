import test from "node:test";
import assert from "node:assert/strict";
import { LocalLlamaCppClient, type LocalModelConfig } from "../src/providers/llama-cpp-local.js";

const config: LocalModelConfig = {
  enabled: true,
  baseUrl: "http://127.0.0.1:8080",
  model: "qwen3-0.6b-instruct-q4",
  maxOutputTokens: 128,
  timeoutMs: 10_000
};

test("local adapter calls loopback llama.cpp and parses OpenAI-compatible output", async () => {
  let called = false;
  const client = new LocalLlamaCppClient(config, async (input, init) => {
    called = true;
    assert.equal(String(input), "http://127.0.0.1:8080/v1/chat/completions");
    assert.equal(init?.method, "POST");
    return new Response(JSON.stringify({
      choices: [{ message: { content: "  Local model ready  " } }],
      usage: { prompt_tokens: 4, completion_tokens: 3, total_tokens: 7 }
    }), { status: 200, headers: { "content-type": "application/json" } });
  });

  const result = await client.generate("Say ready", { dataClass: "public" });
  assert.equal(called, true);
  assert.equal(result.text, "Local model ready");
  assert.deepEqual(result.usage, { promptTokens: 4, outputTokens: 3, totalTokens: 7 });
});

test("local adapter blocks remote endpoints", async () => {
  const client = new LocalLlamaCppClient({ ...config, baseUrl: "https://example.com" }, async () => {
    throw new Error("fetch must not be called");
  });
  await assert.rejects(() => client.generate("hello", { dataClass: "public" }), /loopback endpoint/);
});

test("local adapter is opt-in", async () => {
  const client = new LocalLlamaCppClient({ ...config, enabled: false }, async () => {
    throw new Error("fetch must not be called");
  });
  await assert.rejects(() => client.generate("hello", { dataClass: "public" }), /disabled/);
});

test("local adapter refuses confidential prompts", async () => {
  const client = new LocalLlamaCppClient(config, async () => {
    throw new Error("fetch must not be called");
  });
  await assert.rejects(
    () => client.generate("private data", { dataClass: "confidential" as "public" }),
    /Only public or non-confidential/
  );
});
