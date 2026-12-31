# NVIDIA NIM deployment runbook

This runbook turns the existing private NIM adapter into a deployable, verifiable service. It does not claim that a GPU host or NIM is already running.

## Prerequisites

- A Linux host with a supported NVIDIA GPU, NVIDIA driver and NVIDIA Container Toolkit.
- Docker Engine and the Docker Compose plugin.
- An NGC Personal API Key with access to the selected NIM container/model.
- Review of the selected model's support matrix, license and GPU memory requirements before provisioning.

The Cloudflare Worker and an Android Mali GPU cannot host CUDA/NIM inference. Run NIM on a separate supported NVIDIA GPU host.

## Configure

From the repository's `runtime/` directory, create a private `.env` file (never commit it):

```dotenv
BRAIN_RUNTIME_TOKEN=<random-secret-at-least-32-characters>
BRAIN_INFERENCE_BACKEND=nvidia-nim
NGC_API_KEY=<your-ngc-personal-api-key>
NVIDIA_NIM_IMAGE=nvcr.io/nim/meta/llama-3.1-8b-instruct:1.8.0
NVIDIA_NIM_URL=http://nim:8000
NVIDIA_NIM_MODEL=meta/llama-3.1-8b-instruct
PRIVATE_MODEL_HOSTS=llama,llama-chat,llama-code,llama-translate,llama-plan,nim,localhost,127.0.0.1
```

Use the exact image tag, model identifier and profile supported by the current NVIDIA NIM support matrix for the selected GPU. The example above is a configuration example, not a recommendation that every GPU can run this model.

## Start and verify

```bash
docker compose --profile nvidia-nim up -d
docker compose ps
docker compose logs -f nim
```

Wait for NIM readiness. NIM can be running before the model has finished loading:

```bash
docker compose exec runtime python -c "import urllib.request; print(urllib.request.urlopen('http://nim:8000/v1/health/ready', timeout=5).read().decode())"
```

Then verify that the model is listed:

```bash
docker compose exec runtime python -c "import urllib.request; print(urllib.request.urlopen('http://nim:8000/v1/models', timeout=10).read().decode())"
```

The private runtime's authenticated `/health` endpoint reports ready only after a successful generation has also been verified. A readiness response alone is not proof that end-to-end inference works.

## End-to-end smoke test

Use the repository's multilingual smoke test only after the Brain Gateway and private runtime are configured. Verify a real authenticated chat generation, then test Russian, Tajik and English separately. Do not expose the NIM port publicly; keep it on the private Docker network.

## Private BGE-M3 embedding NIM

The semantic-memory path uses BGE-M3 through the current NeMo Retriever Embedding NIM image. The model returns 1024-dimensional vectors and supports Tajik in its published training-language list, though retrieval quality must still be benchmarked.

Add these values to the private `runtime/.env` file:

```dotenv
NVIDIA_NIM_EMBEDDING_IMAGE=nvcr.io/nim/nvidia/nemotron-embed:2.5
NVIDIA_NIM_EMBEDDING_URL=http://nim-embedding:8000
NVIDIA_NIM_EMBEDDING_MODEL=baai/bge-m3
NVIDIA_NIM_CACHE_DIR=./nim-cache
NVIDIA_NIM_WEIGHTS_DIR=./nim-weights
```

Start the embedding service:

```bash
docker compose --profile nvidia-embedding up -d nim-embedding runtime
docker compose logs -f nim-embedding
```

From the repository's `runtime/` directory, verify that the embedding NIM is actually ready and serves the requested model (not the image default):

```bash
docker compose exec runtime python verify_nim_embedding.py
```

The verifier polls the private NIM readiness endpoint, checks the exact model ID from `NVIDIA_NIM_EMBEDDING_MODEL`, submits a real one-item embedding request, and validates the returned 1024-dimensional finite vector. It handles asynchronous `202` responses by polling the returned request ID and exits non-zero on invalid IDs, failed inference, wrong dimensions, or timeout. This smoke test proves NIM inference only; authenticated end-to-end memory indexing, semantic retrieval, and cross-user isolation tests are still required.
```

Verify readiness and the served model from the private runtime container:

```bash
docker compose exec runtime python -c "import urllib.request; print(urllib.request.urlopen('http://nim-embedding:8000/v1/health/ready', timeout=5).read().decode())"
docker compose exec runtime python -c "import urllib.request; print(urllib.request.urlopen('http://nim-embedding:8000/v1/models', timeout=10).read().decode())"
```

The BGE-M3 request contract is `model`, `input` and `encoding_format=float`; it does not accept the dynamic `dimensions` or `input_type` fields. The runtime rejects responses that are not exactly 1024-dimensional. Before enabling semantic retrieval, run the database policy regression suite from the repository root:

```bash
supabase test db
```

The `supabase/tests/user_memory_embeddings_rls_test.sql` suite seeds two temporary Auth users and one memory/embedding fixture, verifies authenticated read-only grants, checks owner A's semantic retrieval, proves owner B receives zero rows from both the embedding table and semantic RPC, and rolls the transaction back. CI also checks that these assertions remain present; CI's static checks do not replace executing the pgTAP suite against a running local Supabase stack.

Do not enable semantic retrieval until this private NIM responds successfully and the end-to-end user-isolation tests pass.

### Verified BGE-M3 hardware and model selection

The current NeMo Retriever Embedding NIM 2.5 image supports `baai/bge-m3`, but its default model is Nemotron 3.5 Embed. The Compose service therefore explicitly sets `NIM_ENGINE_MODEL_NAME=baai/bge-m3`; do not remove that setting or allow automatic model selection.

NVIDIA's current support matrix lists these optimized BGE-M3 profiles: A10G with 24 GiB, L40S with 48 GiB, L20 with 48 GiB, H20 with 96 GiB, A100 SXM4 with 80 GiB, and H100 HBM3 with 80 GiB. The non-optimized fallback lists 33 GiB GPU memory and about 8.8 GB disk. The container host also requires an x86 CPU with at least 8 cores, a compatible NVIDIA driver, Docker, and NVIDIA Container Toolkit. These are NIM host requirements, not requirements for the Cloudflare Worker or Android client.

Before renting or provisioning a GPU host, verify its exact GPU model, available VRAM, CPU architecture, disk capacity, and monthly cost. A GPU below the listed optimized profiles must not be assumed to run BGE-M3 successfully.


## Troubleshooting

- `401/403` while pulling the image/model: verify NGC key validity and access rights.
- `/v1/health/ready` returns `503`: the model is still loading or the selected profile/GPU resources are incompatible; inspect NIM logs and its support matrix.
- Runtime says model server is unhealthy: confirm the runtime and NIM share the private Compose network and that `NVIDIA_NIM_URL=http://nim:8000`.
- Generation fails although readiness is healthy: verify the exact model ID from `/v1/models`, then inspect the NIM logs and request compatibility.
- Never solve an outage by silently forwarding user prompts to a public model provider.

## Operational and cost gate

NIM requires compatible NVIDIA hardware and can require substantial GPU memory, storage, bandwidth and ongoing GPU-host charges. NGC access, container terms and model licenses vary. Estimate the full monthly GPU cost and validate the license before enabling this backend for users.
