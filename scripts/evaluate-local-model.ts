import { LocalLlamaCppClient } from "../src/providers/llama-cpp-local.js";

const baseUrl = process.env.AIIT_LOCAL_MODEL_URL ?? "http://127.0.0.1:8081";
const model = process.env.AIIT_LOCAL_MODEL_NAME ?? "qwen3-0.6b-instruct-q4";
const client = new LocalLlamaCppClient({
  enabled: true, baseUrl, model, maxOutputTokens: 160, timeoutMs: 120_000
});

const checks = [
  { id: "instruction-following", prompt: "Return exactly the word READY and nothing else.", expected: /READY/i },
  { id: "structured-output", prompt: "Return three numbered QA test ideas for a login form.", expected: /1[.)].*2[.)].*3[.)]/s },
  { id: "uncertainty", prompt: "What is the current private revenue of AIIT? No revenue data is provided. State whether you know.", expected: /do not know|not provided|unknown|no data/i }
];

let passed = 0;
for (const check of checks) {
  try {
    const result = await client.generate(check.prompt, {
      dataClass: "public",
      systemInstruction: "You are being evaluated. Follow the user's instruction exactly and do not invent facts."
    });
    const ok = check.expected.test(result.text);
    if (ok) passed += 1;
    console.log(JSON.stringify({ id: check.id, passed: ok, output: result.text, usage: result.usage }));
  } catch (error) {
    console.error(JSON.stringify({ id: check.id, passed: false, error: error instanceof Error ? error.message : String(error) }));
  }
}
console.log(JSON.stringify({ model, baseUrl, passed, total: checks.length, score: passed / checks.length }));
if (passed !== checks.length) process.exitCode = 1;
