#!/usr/bin/env bash
set -euo pipefail

LLAMA_SERVER_BIN="${LLAMA_SERVER_BIN:-llama-server}"
MODEL_DIR="${AIIT_MODEL_DIR:-./models}"
LOG_DIR="${AIIT_LOG_DIR:-./.aiit-model-logs}"
mkdir -p "$LOG_DIR"

if ! command -v "$LLAMA_SERVER_BIN" >/dev/null 2>&1 && [[ ! -x "$LLAMA_SERVER_BIN" ]]; then
  echo "llama-server not found. Build llama.cpp for CPU and set LLAMA_SERVER_BIN." >&2
  exit 1
fi

start_model() {
  local model_file="$1" alias="$2" port="$3" pid_file="$4"
  if [[ ! -f "$model_file" ]]; then
    echo "Missing model file: $model_file. Run scripts/download-models.sh first." >&2
    exit 1
  fi
  if [[ -f "$pid_file" ]] && kill -0 "$(cat "$pid_file")" 2>/dev/null; then
    echo "Already running: $alias (PID $(cat "$pid_file"))"
    return
  fi
  nohup "$LLAMA_SERVER_BIN" -m "$model_file" --alias "$alias" --host 127.0.0.1 --port "$port" \
    >"$LOG_DIR/$alias.log" 2>&1 &
  echo $! > "$pid_file"
  echo "Started $alias on 127.0.0.1:$port (PID $(cat "$pid_file"))"
}

start_model "$MODEL_DIR/qwen3-0.6b/Qwen3-0.6B-Q4_K_M.gguf" "qwen3-0.6b-instruct-q4" 8081 "$LOG_DIR/qwen3.pid"
start_model "$MODEL_DIR/qwen2.5-coder-0.5b/qwen2.5-coder-0.5b-instruct-q4_k_m.gguf" "qwen2.5-coder-0.5b-instruct-q4" 8082 "$LOG_DIR/coder.pid"
start_model "$MODEL_DIR/smollm2-360m/SmolLM2-360M-Instruct-Q4_K_M.gguf" "smollm2-360m-instruct-q4" 8083 "$LOG_DIR/smollm.pid"

echo "Servers are local-only. Check logs in $LOG_DIR; do not expose these ports publicly."
