#!/usr/bin/env bash
set -euo pipefail

MODEL_REPO="ggml-org/Qwen3-0.6B-GGUF"
MODEL_FILE="Qwen3-0.6B-Q4_0.gguf"
MODEL_DIR="${MODEL_DIR:-./models}"

HF_BIN="$(command -v hf || true)"
if [[ -z "$HF_BIN" ]]; then
  HF_ENV="${HF_ENV:-.venv-hf}"
  if [[ ! -x "$HF_ENV/bin/hf" ]]; then
    python3 -m venv "$HF_ENV"
    "$HF_ENV/bin/python" -m pip install --upgrade pip huggingface_hub
  fi
  HF_BIN="$HF_ENV/bin/hf"
fi

mkdir -p "$MODEL_DIR"
"$HF_BIN" download "$MODEL_REPO" "$MODEL_FILE" --local-dir "$MODEL_DIR"
mv -f "$MODEL_DIR/$MODEL_FILE" "$MODEL_DIR/model.gguf"
echo "Model ready at $MODEL_DIR/model.gguf"
