# CPU-only model integration

**Status:** integration code and routing catalogue added; model weights are not bundled, downloaded, or running yet.

## Selected model set

All three candidates are compact and have Apache-2.0 model licenses in their official model cards. Confirm the exact license file for the exact checkpoint/quantization before commercial distribution.

| Department work | Model | Why selected |
|---|---|---|
| General planning, research, product management, AI research, sales, finance, legal/compliance drafting | Qwen3-0.6B-Instruct | Compact general instruction model; shared by multiple departments |
| Software engineering, QA, defensive security code review | Qwen2.5-Coder-0.5B-Instruct | Code-specialized small model |
| Marketing drafts, support classification, operations summaries | SmolLM2-360M-Instruct | Small model for lightweight text tasks |

The exact 13 department routes are in `config/department-model-routing.json`; model metadata and upstream sources are in `config/local-models.json`.

## Upstream source projects

- Qwen3 model code: https://github.com/QwenLM/Qwen3
- Qwen3-0.6B weights: https://huggingface.co/Qwen/Qwen3-0.6B
- Qwen2.5-Coder model code: https://github.com/QwenLM/Qwen2.5-Coder
- Qwen2.5-Coder-0.5B-Instruct weights: https://huggingface.co/Qwen/Qwen2.5-Coder-0.5B-Instruct
- SmolLM training/inference code: https://github.com/huggingface/smollm
- SmolLM2-360M-Instruct weights: https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct
- CPU inference runtime: https://github.com/ggml-org/llama.cpp

## Why we do not copy whole upstream repositories or weights into this repo

Model source code, model weights, tokenizer files and quantized conversions are separate artifacts. Copying every upstream repository into AIIT would add large amounts of unrelated training code and create license/attribution and update obligations. Instead, AIIT records the exact upstream source, checkpoint and license, and uses the upstream runtime as a separately installed dependency. Do not commit model weights or generated customer data to Git.

## CPU setup (manual; no GPU required)

1. Install/build llama.cpp for CPU using its official instructions: https://github.com/ggml-org/llama.cpp
2. Obtain a GGUF conversion/quantization of one of the approved checkpoints. Verify its provenance and license; prefer Q4_K_M as a first low-memory experiment.
3. Keep the model file outside the Git repository, for example under a local `models/` directory.
4. Start the llama.cpp OpenAI-compatible server bound to loopback only, using the model file and a local port such as 8080.
5. Configure the matching model alias in the local runtime, then explicitly enable it. The repository default is disabled.
6. Run `npm run check`, then test with public, non-confidential prompts only.

Example server command (replace the path with the verified GGUF file):
```bash
./llama-server -m ./models/approved-model.gguf --host 127.0.0.1 --port 8080
```

The TypeScript adapter in `src/providers/llama-cpp-local.ts` calls only `http://localhost`, `http://127.0.0.1`, or `http://[::1]` over HTTP. It is disabled by default, refuses remote endpoints, limits prompt/output sizes, and has no remote or paid fallback.

## Limitations and safety

- CPU inference is supported, but speed depends on CPU instruction support, RAM, context length and quantization. A model being CPU-compatible does not mean it will be fast.
- Fine-tuning is a separate workload. CPU LoRA/QLoRA is possible for small experiments but can be very slow and memory-limited; this integration does not claim to train any model.
- Small models are not trusted for final legal advice, financial decisions, security approvals, or customer commitments. Human review remains mandatory.
- This is an adapter and routing foundation, not evidence that model weights are installed or that the company has a live AI workforce.
- No cloud provider, paid API, paid fallback, automatic download, or automatic runtime startup is enabled.
