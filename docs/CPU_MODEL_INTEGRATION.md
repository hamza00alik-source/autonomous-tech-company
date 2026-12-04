# CPU-only model integration

**Status:** the local adapter, model catalogue, department worker factory, download helper, smoke evaluator and optional CPU LoRA script are in the repository. Weights are not bundled or downloaded, no inference server is running, and no trained AIIT adapter exists yet.

## Selected model set

| Department work | Model | Why selected |
|---|---|---|
| General planning, research, product management, AI research, sales, finance, legal/compliance drafting | Qwen3-0.6B-Instruct | Compact general instruction model |
| Software engineering, QA, defensive security code review | Qwen2.5-Coder-0.5B-Instruct | Code-specialized small model |
| Marketing drafts, support classification, operations summaries | SmolLM2-360M-Instruct | Compact model for lightweight text tasks |

The exact 13 department routes are in `config/department-model-routing.json`. Exact GGUF repositories and filenames are in `config/local-models.json` and `docs/MODEL_OPERATIONS.md`.

## Upstream source projects

- Qwen3: https://github.com/QwenLM/Qwen3
- Qwen2.5-Coder: https://github.com/QwenLM/Qwen2.5-Coder
- SmolLM: https://github.com/huggingface/smollm
- CPU inference runtime: https://github.com/ggml-org/llama.cpp

We integrate model artifacts and runtime interfaces rather than copying entire upstream repositories. This avoids unrelated code, duplicated dependencies and license/attribution problems. Keep upstream notices and verify exact checkpoint and conversion terms before commercial distribution.

## Setup

Follow [Model Operations](MODEL_OPERATIONS.md) for exact quantized GGUF downloads, CPU server commands, worker registration and smoke evaluation. The three Q4_K_M files total approximately 1.25 GB, excluding runtime overhead and caches.

The adapter in `src/providers/llama-cpp-local.ts` accepts only HTTP loopback endpoints, is opt-in, limits prompt/output sizes and has no remote or paid fallback. Keep the server bound to 127.0.0.1.

## Fine-tuning

See [training/README.md](../training/README.md). A CPU-only LoRA training script is included for Qwen2.5-Coder-0.5B-Instruct using Hugging Face Transformers and PEFT. It is optional, may be extremely slow and memory-intensive, and has not been run in CI. Use only rights-cleared data and evaluate on a held-out set. A trained adapter is not automatically deployed.

## Limitations

- CPU inference speed depends on CPU architecture, RAM, context length and quantization.
- CPU fine-tuning can take hours or days and may exceed a low-memory machine.
- Small models are not trusted for final legal advice, financial decisions, security approvals or customer commitments.
- Workers have no external communication, publishing, payment, shell or deployment tools.
- No model weights, running server, trained AIIT model, active workforce or revenue are claimed.
