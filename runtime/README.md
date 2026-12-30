# VYDRALIS Private Brain Runtime

This is a self-hostable inference adapter. It runs a local GGUF model through the pinned multi-architecture **llama.cpp server v1.2.0** image and exposes the exact private API expected by the Cloudflare Worker. It does not call OpenAI, Gemini, Grok, or another hosted model API.

## What it provides

- Authenticated `GET /health` for the Worker health probe.
- Authenticated `POST /v1/generate` matching `docs/BRAIN_RUNTIME.md`.
- Task-based private model routing for chat, code, translation and planning; unconfigured task routes fall back only to the private chat model, and public/external model-provider hosts are rejected.
- Qwen3 thinking mode is explicitly enabled with a 512-token reasoning budget. Sampling follows the upstream recommendations for thinking mode (`temperature=0.6`, `top_p=0.95`, `top_k=20`, `min_p=0`) and uses `presence_penalty=1.5` for the quantized GGUF. llama.cpp separates internal reasoning metadata from final content, and only the final structured answer is returned to the Worker. A strict JSON Schema constrains the answer shape and memory suggestion categories, sizes and counts before the Worker receives it.
- Local model inference through an internal Docker network.
- Prompt assembly from conversation history and the user's saved memories.
- Consent-gated, structured memory suggestions. Suggestions are returned to the Worker and remain pending until the user approves them.
- Request validation, timeouts, bounded context, and no access-log capture of message bodies.

## Private model routes

- Chat uses `LLAMA_CHAT_URL`, falling back to `LLAMA_CPP_URL` (the bundled `llama` service).
- Optional code, translation and planning services can be attached to the same private Docker network and configured with `LLAMA_CODE_URL` and `LLAMA_TRANSLATE_URL` and `LLAMA_PLAN_URL`.
- `PRIVATE_MODEL_HOSTS` is an explicit hostname allowlist. The router rejects HTTPS/public hosts and does not fall back to hosted providers.
- Model display identifiers can be set with `LLAMA_MODEL_NAME_CHAT`, `LLAMA_MODEL_NAME_CODE` and `LLAMA_MODEL_NAME_TRANSLATE`.

Only the chat model is included in the starter Compose stack. Code, translation and planning tasks fall back to that same private chat model until dedicated local model services are provisioned; they never fall back to a hosted provider.

## Tunnel options

- For a stable hostname on a domain managed by Cloudflare, use the named `tunnel` profile and set `CLOUDFLARE_TUNNEL_TOKEN`.
- For temporary testing without owning a domain or creating a tunnel token, use `docker compose --profile quick-tunnel up -d`, then inspect `docker compose logs cloudflared-quick` for the generated `trycloudflare.com` URL. Quick Tunnel URLs are temporary and change after a restart; update the Worker `BRAIN_RUNTIME_URL` secret accordingly.
- Both tunnel options expose only the runtime API, which still requires the private bearer token. Do not expose ports 8000 or 8080 directly.

## Deployment options

- `DEPLOY_OCI.md` describes an optional Oracle Always Free CPU host. It is not guaranteed to be available in every region and is intended for development/testing only.

## Requirements

- A Linux host with Docker Compose.
- A GGUF model file that you are legally permitted to run.
- For useful speed, a compatible GPU and llama.cpp GPU build. CPU mode is the default but can be slow.
- A public HTTPS route from the Cloudflare Worker to this private service. Keep port 8000 bound to localhost and expose it through an authenticated Cloudflare Tunnel or another HTTPS reverse proxy. Do not expose the llama.cpp port.

## Start

1. Copy `.env.example` to `.env` and set a random token:

   ```sh
   openssl rand -hex 32
   ```

2. Download a small starter model file. The recommended initial test is `ggml-org/Qwen3-0.6B-GGUF` (Apache-2.0, Q4_0 quantization, about 429 MB). You can use the included `./download-model.sh` script, or run:

   ```sh
   python -m pip install -U huggingface_hub
   hf download ggml-org/Qwen3-0.6B-GGUF Qwen3-0.6B-Q4_0.gguf --local-dir ./models
   mv ./models/Qwen3-0.6B-Q4_0.gguf ./models/model.gguf
   ```

   The upstream Qwen3 model card states support for 100+ languages and dialects, but that is not a VYDRALIS quality guarantee; the included smoke test checks seventeen languages and broader language quality must be benchmarked after deployment. This is an open-weight starter model, not a proprietary VYDRALIS-trained model. See https://huggingface.co/Qwen/Qwen3-0.6B. Inference runs locally in your runtime container; the model host is used only to download the weights. Model weights are deliberately not committed to Git.
3. Start the stack:

   ```sh
   docker compose --env-file .env -f compose.yaml up -d --build
   ```

4. Check the runtime locally. The health endpoint returns HTTP 503 until the first real generation succeeds; this prevents a merely running HTTP server from being reported as a ready Brain.

   ```sh
   curl -H "Authorization: Bearer $BRAIN_RUNTIME_TOKEN" http://127.0.0.1:8000/health
   ```

5. To expose the private runtime to the Cloudflare Worker, create a Cloudflare Tunnel and route a hostname to `http://runtime:8000` in the tunnel's private Docker network. Put its token in `.env` as `CLOUDFLARE_TUNNEL_TOKEN`, then start the optional tunnel service:

   ```sh
   docker compose --env-file .env -f compose.yaml --profile tunnel up -d
   ```

   Keep the llama.cpp service private; expose only the authenticated runtime API through the tunnel.

6. Configure Cloudflare Worker secrets:
   - `BRAIN_RUNTIME_URL`: the HTTPS origin exposed by your authenticated tunnel.
   - `BRAIN_RUNTIME_TOKEN`: the same random token from `.env`.
   - `SUPABASE_SERVICE_ROLE_KEY`: required if the Worker should persist assistant replies and pending memory suggestions.

7. Run the multilingual local smoke test with `BRAIN_RUNTIME_TOKEN` set in your shell:

   ```sh
   sudo docker compose --env-file .env -f compose.yaml exec runtime python verify_runtime.py
   ```

   It sends short English, Russian, Tajik, Spanish, French, German, Brazilian Portuguese, Simplified Chinese, Turkish, Indonesian, Japanese, Korean, Hindi, Italian and Dutch prompts, checks non-empty model output, and confirms the generation-verified health response. Then verify `GET /api/brain/status` and send an authenticated chat request through the Worker.

## Tests

From this directory:

```sh
python -m pip install -r requirements.txt
pytest -q
```

## Important

This adapter is not a trained proprietary VYDRALIS foundation model. It is the self-hosted runtime for an openly licensed model chosen and supplied by the project operator. Review the selected model's license, acceptable-use terms, memory quality, and hardware requirements before production use. No model file or inference host is included in the repository.
