#!/usr/bin/env bash
set -euo pipefail

MODEL_REPO="ggml-org/Qwen3-0.6B-GGUF"
MODEL_FILE="Qwen3-0.6B-Q4_0.gguf"
MODEL_DIR="${MODEL_DIR:-./models}"

if ! command -v hf >/dev/null 2>&1; then
  echo "Install the Hugging Face CLI first: python -m pip install -U huggingface_hub" >&2
  exit 1
fi

mkdir -p "$MODEL_DIR"
hf download "$MODEL_REPO" "$MODEL_FILE" --local-dir "$MODEL_DIR"
mv -f "$MODEL_DIR/$MODEL_FILE" "$MODEL_DIR/model.gguf"
echo "Model ready at $MODEL_DIR/model.gguf"
