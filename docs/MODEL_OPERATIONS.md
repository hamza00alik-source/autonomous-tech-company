# AIIT model operations

## Verified integration scope

The local llama.cpp adapter is implemented and its mock tests pass in CI. It is disabled by default. No actual model weights are stored in this repository, no inference server is hosted by GitHub, and no live inference benchmark has been completed.

## Recommended CPU GGUF files

Use the Q4_K_M quantization as a starting balance between file size and quality. Quantized model artifacts are separate from source code; do not copy large weights into Git.

| Department group | Checkpoint | GGUF source | Approximate file size |
|---|---|---|---:|
| General planning/research/product/sales/finance/compliance drafts | Qwen3-0.6B | https://huggingface.co/tensorblock/Qwen_Qwen3-0.6B-GGUF | ~484 MB |
| Engineering/QA/defensive code review | Qwen2.5-Coder-0.5B-Instruct | https://huggingface.co/Qwen/Qwen2.5-Coder-0.5B-Instruct-GGUF | ~491 MB |
| Marketing/support/operations drafts | SmolLM2-360M-Instruct | https://huggingface.co/lmstudio-community/SmolLM2-360M-Instruct-GGUF | ~271 MB |

The download script retrieves these exact files. Quantized copies are produced by third parties unless the repository is maintained by the original model publisher; preserve upstream attribution and verify the model card/license for the exact artifact before commercial use. The original Qwen and SmolLM model families have their own license terms; do not assume every community conversion has identical terms.

## Download

Install Hugging Face CLI using the official Hugging Face instructions, then run:

```bash
bash scripts/download-models.sh
```

Model files go under `./models` (ignored by Git). The download needs internet and about 1.3 GB of disk space, plus runtime memory. It is not a GitHub-hosted model service.

## Run CPU server

Build llama.cpp for CPU using its official repository: https://github.com/ggml-org/llama.cpp

Start one model at a time. Example:

```bash
./llama-server -m ./models/qwen3-0.6b/Qwen3-0.6B-Q4_K_M.gguf --alias qwen3-0.6b --host 127.0.0.1 --port 8080
```

For the coder or SmolLM2 model, use its corresponding local file and alias. Keep the server bound to loopback. Never expose this unauthenticated local endpoint to the public internet.

## Department worker registration

Use `createDepartmentWorkers(routes, clients)` from `src/department-workers.ts`. It creates one worker per configured department route. Workers can only draft text through a local model client; they have no browser, email, publishing, payment, shell or deployment tools. Register the returned workers with `CompanyEngine`. The engine continues to apply owner-approval gates.

## Evaluate

With a local server running:

```bash
AIIT_LOCAL_MODEL_NAME=qwen3-0.6b npm run evaluate:local
```

This is a small smoke test, not a comprehensive benchmark. Repeat with each model and keep results for comparison. Do not promote a model based on this smoke test alone.

## Fine-tuning

See [training/README.md](../training/README.md). CPU LoRA training is optional and resource-intensive. It is not executed in CI or automatically on the owner’s phone.
