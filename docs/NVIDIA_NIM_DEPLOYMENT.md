# NVIDIA NIM deployment runbook

This runbook describes the deployment of private NVIDIA NIM services. It does not claim that a GPU host or NIM is already running.

## Prerequisites

- Linux host with a supported NVIDIA GPU, compatible NVIDIA driver and NVIDIA Container Toolkit.
- Docker Engine and Docker Compose plugin.
- NGC access for the selected NIM image/model artifact.
- Review of the model's current support matrix, license and GPU memory requirements.

Cloudflare Workers and Android Mali GPUs cannot host CUDA/NIM inference. Run NIM on a separate supported NVIDIA GPU host.

## Private chat NIM

From `runtime/`, create a private `.env` file:

```dotenv
BRAIN_RUNTIME_TOKEN=<random-secret-at-least-32-characters>
BRAIN_INFERENCE_BACKEND=nvidia-nim
NGC_API_KEY=<your-ngc-personal-api-key>
NVIDIA_NIM_IMAGE=nvcr.io/nim/meta/llama-3.1-8b-instruct:1.8.0
NVIDIA_NIM_URL=http://nim:8000
NVIDIA_NIM_MODEL=meta/llama-3.1-8b-instruct
PRIVATE_MODEL_HOSTS=llama,llama-chat,llama-code,llama-translate,llama-plan,nim,nim-embedding,localhost,127.0.0.1
```

Use the exact image tag, model identifier and profile supported by the current NVIDIA NIM support matrix for the selected GPU. The example is configuration only; it is not a claim that every GPU can run this model.

Start and inspect:

```bash
docker compose --profile nvidia-nim up -d
docker compose ps
docker compose logs -f nim
```

Verify readiness and the served model before routing traffic. The private runtime's authenticated `/health` endpoint reports healthy only after a successful generation has been verified.

## Private semantic embedding NIM

VYDRALIS uses the current **Nemotron 3.5 Embed 1B BF16** artifact with NeMo Retriever Embedding NIM 2.5.

- Container: `nvcr.io/nim/nvidia/nemotron-embed:2.5`
- Served model ID: `nvidia/Nemotron-3.5-Embed-1B-BF16`
- Native dimension: 2048; VYDRALIS requests 1024 dimensions.
- Indexing uses `input_type=passage`; query embedding uses `input_type=query`.
- English and Russian are included in the model card's 34-language text evaluation. Tajik is not in that published evaluation set and must be treated as experimental.

Configure in the private `runtime/.env` file:

```dotenv
NVIDIA_NIM_EMBEDDING_IMAGE=nvcr.io/nim/nvidia/nemotron-embed:2.5
NVIDIA_NIM_EMBEDDING_URL=http://nim-embedding:8000
NVIDIA_NIM_EMBEDDING_MODEL=nvidia/Nemotron-3.5-Embed-1B-BF16
NVIDIA_NIM_CACHE_DIR=./nim-cache
NVIDIA_NIM_WEIGHTS_DIR=./nim-weights
```

The Compose service sets `NIM_ENGINE_MODEL_NAME` to the configured served model name and mounts a writable cache and model-weight directory. Start the service:

```bash
docker compose --profile nvidia-embedding up -d nim-embedding runtime
docker compose logs -f nim-embedding
```

Wait for model loading. Then verify the exact served model and a real embedding response:

```bash
docker compose exec runtime python verify_nim_embedding.py
```

The verifier checks readiness and `/v1/models`, then submits both a text document and a locally generated synthetic PNG as passage inputs with `dimensions=1024`. It explicitly sets `modality=text` and `modality=image`, validates the exact model ID, response count, index, dimensions and finite vector values, and handles asynchronous `202` responses. This verifies the multimodal image path without an NVIDIA hosted API key or any external image download.

## Multilingual retrieval benchmark

After the NIM service and private Brain runtime are connected, run this synthetic benchmark from the repository root:

```bash
BRAIN_RUNTIME_URL=https://<private-runtime-origin> \
BRAIN_RUNTIME_TOKEN=<runtime-token> \
node scripts/benchmark-semantic-memory.mjs
```

The harness tests six synthetic passages with 18 queries across Tajik, Russian and English, reporting Recall@1, Recall@3 and MRR for each language. It does not use personal memory data. A real benchmark result is still pending until it runs against the live NIM service.

For this synthetic benchmark only, you can avoid provisioning a GPU by using NVIDIA's hosted preview endpoint. Generate an API key from the [NVIDIA Nemotron 3.5 Embed 1B model page](https://build.nvidia.com/nvidia/nemotron-3_5-embed-1b), then run:

```bash
NVIDIA_API_KEY=<your-key> node scripts/benchmark-semantic-memory.mjs
```

The script sends only its synthetic test corpus to NVIDIA's hosted trial endpoint. Do not use this option with private user memories or confidential data. Hosted preview access is for evaluation, not the production runtime; production remains self-hosted/private.

## Semantic memory database and cleanup

The database stores 1024-dimensional vectors with an active-model constraint. The semantic search RPC uses `SECURITY INVOKER` and filters both vectors and source memories by `auth.uid()`. Authenticated users can read only their own vectors and cannot insert, update or delete them.

Indexing is idempotent through SHA-256 content hashes and keyset pagination. Archive cleanup is performed through a restricted service-role RPC that re-checks the source memory's active state inside the database DELETE statement. A per-user advisory transaction lock shared with a trigger on `user_memories.is_active` serializes archive/reactivation updates against cleanup, preventing a concurrently reactivated memory from losing its vector. Cleanup requests are bounded to 100 candidate IDs.

Run the SQL regression suite where a local Supabase stack with pgTAP is available:

```bash
supabase test db
```

The semantic RLS suite checks cross-user isolation. The cleanup suite checks that only archived vectors are deleted and that untrusted roles cannot execute the cleanup RPC. CI's static source checks and direct SQL transaction tests do not replace running the full pgTAP suite.

## Current blockers and operational gate

No NVIDIA GPU host has been provisioned, the NIM container is not running, and the vector table currently has no persisted embeddings. Thus the live NIM smoke test, end-to-end user-memory indexing/search and measured multilingual benchmark remain pending. The implementation and automated regression coverage are prepared, but these live checks cannot be truthfully marked complete without an actual inference host.

Do not rent or provision a paid GPU without explicit approval. Keep NGC credentials, the Brain runtime token and the Supabase service-role secret out of the browser and repository. Never solve an inference outage by silently forwarding prompts to a public model provider.

## Official references

- Nemotron 3.5 Embed 1B model card: https://build.nvidia.com/nvidia/nemotron-3_5-embed-1b/modelcard
- NeMo Retriever Embedding NIM 2.5 support matrix: https://docs.nvidia.com/nim/nemo-retriever/embedding/2.5/support-matrix.html
- NIM 2.5 model artifacts and pinned revisions: https://docs.nvidia.com/nim/nemo-retriever/embedding/2.5/model-artifacts.html
- Embedding API modes and dimensions: https://docs.nvidia.com/nim/nemo-retriever/embedding/latest/use-the-api-openai.html
- NVIDIA NIM developer FAQ: https://docs.api.nvidia.com/nim/docs/product
