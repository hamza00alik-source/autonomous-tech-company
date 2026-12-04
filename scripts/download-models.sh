#!/usr/bin/env bash
set -euo pipefail

if ! command -v hf >/dev/null 2>&1; then
  echo "Install Hugging Face CLI first: pip install -U huggingface_hub" >&2
  exit 1
fi

MODEL_DIR="${AIIT_MODEL_DIR:-./models}"
mkdir -p "$MODEL_DIR"

# Small GGUF quantizations for CPU inference. Model weights stay outside Git.
hf download tensorblock/Qwen_Qwen3-0.6B-GGUF Qwen3-0.6B-Q4_K_M.gguf --local-dir "$MODEL_DIR/qwen3-0.6b"
hf download Qwen/Qwen2.5-Coder-0.5B-Instruct-GGUF qwen2.5-coder-0.5b-instruct-q4_k_m.gguf --local-dir "$MODEL_DIR/qwen2.5-coder-0.5b"
hf download lmstudio-community/SmolLM2-360M-Instruct-GGUF SmolLM2-360M-Instruct-Q4_K_M.gguf --local-dir "$MODEL_DIR/smollm2-360m"

echo "Downloads complete. Verify each model card and license before commercial distribution."
echo "Model files are stored in: $MODEL_DIR"
