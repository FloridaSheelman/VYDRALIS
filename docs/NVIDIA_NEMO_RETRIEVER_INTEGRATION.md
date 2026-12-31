# NVIDIA NeMo Retriever and semantic memory integration

## Selected embedding model

The active semantic-memory model is **NVIDIA Nemotron 3.5 Embed 1B BF16**, served privately by NVIDIA NeMo Retriever Embedding NIM 2.5.

- Served model ID: `nvidia/Nemotron-3.5-Embed-1B-BF16`
- NIM image: `nvcr.io/nim/nvidia/nemotron-embed:2.5`
- Native vector size: 2048; VYDRALIS requests **1024 dimensions** to preserve the existing pgvector schema.
- Request modes: `input_type=passage` for indexing and `input_type=query` for retrieval. These must match the model's documented retrieval contract.
- Modalities: `text`, `image`, and `text_image`. Images are document inputs and must use `input_type=passage`; retrieval queries remain text-only. The model supports document-page images containing text, tables, charts and infographics.
- Model-card evaluation: 34 text languages and 18 image languages, including English and Russian. Tajik is not in either published evaluation set; Tajik retrieval is an explicit experimental benchmark target and must not be described as validated in advance.

The former BGE-M3 selection has been superseded. NVIDIA's current BGE-M3 API Catalog page marks that endpoint deprecated, while the current NeMo Retriever Embedding NIM 2.5 support matrix lists Nemotron 3.5 Embed models. The current model choice therefore follows the supported NIM release rather than relying on the deprecated BGE-M3 endpoint.

Official references:
- Nemotron 3.5 Embed 1B model card: https://build.nvidia.com/nvidia/nemotron-3_5-embed-1b/modelcard
- NeMo Retriever Embedding NIM 2.5 support matrix: https://docs.nvidia.com/nim/nemo-retriever/embedding/2.5/support-matrix.html
- NIM API input modes and dimensions: https://docs.nvidia.com/nim/nemo-retriever/embedding/latest/use-the-api-openai.html
- NIM 2.5 model artifacts: https://docs.nvidia.com/nim/nemo-retriever/embedding/2.5/model-artifacts.html
- Deprecated BGE-M3 API Catalog page: https://build.nvidia.com/baai/bge-m3
- Supabase pgvector: https://supabase.com/docs/guides/database/extensions/pgvector

## Implemented

- The Brain runtime has an authenticated private embedding endpoint and rejects public model-provider hosts.
- The embedding client validates item count, order, indices, finite values and exactly 1024 output dimensions. It sends the explicit `input_type` and `dimensions=1024` parameters required by Nemotron 3.5 Embed. The deployment verifier now also submits a generated local PNG as an image passage to smoke-test the multimodal NIM endpoint; this verifies model capability only and does not yet add image uploads or visual-memory records to the VYDRALIS product.
- The Worker uses passage mode when indexing and query mode when searching.
- Supabase stores `vector(1024)` with a model-id constraint matching the active Nemotron 3.5 model.
- The semantic RPC is `SECURITY INVOKER`, scopes both source memories and embeddings to `auth.uid()`, and excludes archived memories.
- Authenticated users have read-only access to their own vectors; only the trusted service role can write or run cleanup.
- Indexing uses SHA-256 content hashes, keyset pagination and bounded batches.
- Archive cleanup now calls an atomic PostgreSQL RPC. Candidate IDs are discovered from complete owner-scoped scans, but the database re-checks `is_active` in the same DELETE statement. A memory re-activated after the Worker scan is therefore not deleted. Cleanup batches are capped at 100.
- Semantic retrieval remains additive. If private inference is unavailable, lexical retrieval continues to work.

## Multilingual benchmark

Run the benchmark from the repository root after a private runtime is deployed:

```bash
BRAIN_RUNTIME_URL=https://<private-runtime-origin> \
BRAIN_RUNTIME_TOKEN=<runtime-token> \
node scripts/benchmark-semantic-memory.mjs
```

The harness embeds six synthetic passages and 18 translated queries across Tajik, Russian and English. It reports Recall@1, Recall@3 and MRR per language. It does not send user memory data; the corpus is synthetic. A benchmark result is not available until it is run against a real NIM endpoint. Tajik is experimental because it is not listed in the model card's 34-language evaluation set.

A GPU host is not required for this **synthetic evaluation only**. You can use NVIDIA's hosted preview endpoint by generating an API key in the [NVIDIA API Catalog](https://build.nvidia.com/nvidia/nemotron-3_5-embed-1b), then running:

```bash
NVIDIA_API_KEY=<your-key> node scripts/benchmark-semantic-memory.mjs
```

This sends only the six synthetic passages and their translated queries to NVIDIA's hosted trial endpoint. Do not use this mode with real user memories or confidential content. The hosted API is for development/evaluation, not the private production architecture; production still requires the self-hosted NIM deployment described below.

## Remaining external validation gate

A real NIM inference run requires a supported NVIDIA GPU host, compatible driver, NVIDIA Container Toolkit, Docker Compose and access to the NIM image/model artifacts. Neither the Cloudflare Worker nor the Android Mali GPU can run this CUDA service. No GPU host has been provisioned, no NIM container is running, and no model vectors have yet been persisted. Consequently, real embedding generation, end-to-end indexing/search and measured multilingual retrieval scores remain unverified.

Do not rent or provision a paid GPU without explicit approval. Do not put NGC credentials or runtime tokens in the browser or repository.
