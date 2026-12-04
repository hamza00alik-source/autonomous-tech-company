#!/usr/bin/env bash
set -euo pipefail
LOG_DIR="${AIIT_LOG_DIR:-./.aiit-model-logs}"
for name in qwen3 coder smollm; do
  pid_file="$LOG_DIR/$name.pid"
  if [[ -f "$pid_file" ]]; then
    pid="$(cat "$pid_file")"
    if kill -0 "$pid" 2>/dev/null; then
      kill "$pid"
      echo "Stopped $name (PID $pid)"
    fi
    rm -f "$pid_file"
  fi
done
