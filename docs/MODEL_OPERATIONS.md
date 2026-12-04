# AIIT model operations

## Verified integration scope

The local llama.cpp adapter, model catalogue, department worker factory, registration helper, download helper and evaluation script are in the repository. CI verification is required for the latest branch head. No model weights are stored in Git and no local inference server is running in GitHub.

## Recommended CPU GGUF files

Use Q4_K_M as a starting balance between file size and quality. Quantized model artifacts are separate from source code; do not copy large weights into Git.

| Department group | Checkpoint | GGUF source | Approximate file size |
|---|---|---|---:|
| General planning/research/product/sales/finance/compliance drafts | Qwen3-0.6B | https://huggingface.co/tensorblock/Qwen_Qwen3-0.6B-GGUF | ~484 MB |
| Engineering/QA/defensive code review | Qwen2.5-Coder-0.5B-Instruct | https://huggingface.co/Qwen/Qwen2.5-Coder-0.5B-Instruct-GGUF | ~491 MB |
| Marketing/support/operations drafts | SmolLM2-360M-Instruct | https://huggingface.co/lmstudio-community/SmolLM2-360M-Instruct-GGUF | ~271 MB |

The download helper retrieves these exact files. Quantized copies may be third-party conversions; preserve upstream attribution and verify the model card/license for the exact artifact before commercial use.

## Download and start

Install the Hugging Face CLI using official instructions, install/build llama.cpp for CPU from https://github.com/ggml-org/llama.cpp, then run:

```bash
npm run models:download
npm run models:start
```

The downloads need internet and approximately 1.3 GB of disk space, plus runtime memory. The start script launches three separate CPU servers bound to loopback only:

- Qwen3 at 127.0.0.1:8081
- Qwen2.5-Coder at 127.0.0.1:8082
- SmolLM2 at 127.0.0.1:8083

Set `LLAMA_SERVER_BIN` if `llama-server` is not on PATH. Logs and PID files are stored under `.aiit-model-logs/`, which is ignored by Git. Stop them with `npm run models:stop`. Never expose these unauthenticated ports to the public internet.

## Department worker registration

Use `registerLocalDepartmentWorkers(engine, routes, models)` from `src/local-company.ts`. It creates a client per local endpoint, creates one worker per configured department route and registers them with `CompanyEngine`.

The 13 department routes are in `config/department-model-routing.json`. Example endpoint configuration:

```ts
const modelEndpoints = [
  { id: "qwen3-0.6b-instruct-q4", baseUrl: "http://127.0.0.1:8081", enabled: true },
  { id: "qwen2.5-coder-0.5b-instruct-q4", baseUrl: "http://127.0.0.1:8082", enabled: true },
  { id: "smollm2-360m-instruct-q4", baseUrl: "http://127.0.0.1:8083", enabled: true }
];
```

Only enable a model after its local server is running and tested. Workers draft text only; they have no browser, email, publishing, payment, shell or deployment tools. CompanyEngine continues to enforce owner-approval gates.

## Evaluate

Test each model separately, changing URL and model alias:

```bash
AIIT_LOCAL_MODEL_URL=http://127.0.0.1:8081 AIIT_LOCAL_MODEL_NAME=qwen3-0.6b-instruct-q4 npm run evaluate:local
AIIT_LOCAL_MODEL_URL=http://127.0.0.1:8082 AIIT_LOCAL_MODEL_NAME=qwen2.5-coder-0.5b-instruct-q4 npm run evaluate:local
AIIT_LOCAL_MODEL_URL=http://127.0.0.1:8083 AIIT_LOCAL_MODEL_NAME=smollm2-360m-instruct-q4 npm run evaluate:local
```

This is a smoke test, not a comprehensive benchmark. Do not promote a model based on this test alone.

## Fine-tuning

See [training/README.md](../training/README.md). A CPU LoRA script is included for Qwen2.5-Coder-0.5B-Instruct. It requires Python dependencies and a rights-cleared JSONL dataset. It can be extremely slow and memory-intensive; it is not executed in CI or automatically on the owner's phone.
