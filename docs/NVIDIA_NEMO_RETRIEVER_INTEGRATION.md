# NVIDIA NeMo Retriever and semantic memory integration

## Selected embedding model

The semantic-memory baseline uses **BAAI BGE-M3** served privately through the current NVIDIA NeMo Retriever Embedding NIM.

- Model ID: `baai/bge-m3`
- Output: 1024-dimensional dense vectors
- Maximum input: 8192 tokens
- License: MIT
- Multilinguality: the upstream model card reports more than 100 languages. Its published training-language list includes Tajik (`tg`), but warns that low-resource language quality can be lower. Tajik quality still requires direct evaluation.

The current NIM 2.5 support matrix lists BGE-M3. The compose profile uses the current `nvcr.io/nim/nvidia/nemotron-embed:2.5` image with `NIM_ENGINE_MODEL_NAME=baai/bge-m3`. The API request uses only `model`, `input` and `encoding_format=float`; this model does not use the dynamic `dimensions` or `input_type` parameters.

Official references:
- NVIDIA BGE-M3 API contract: https://docs.api.nvidia.com/nim/reference/baai-bge-m3-invoke
- NVIDIA NeMo Retriever NIM 2.5 support matrix: https://docs.nvidia.com/nim/nemo-retriever/embedding/2.5/support-matrix.html
- BGE-M3 model card and multilingual details: https://huggingface.co/BAAI/bge-m3
- Supabase pgvector and vector similarity: https://supabase.com/docs/guides/database/extensions/pgvector
- Supabase HNSW indexes: https://supabase.com/docs/guides/ai/vector-indexes/hnsw-indexes

## Implemented so far

- The Brain runtime has a private NIM embedding route contract. It requires an allow-listed private host and an explicit model identifier; public hosted model endpoints are rejected.
- `runtime/embeddings.py` implements a bounded private embeddings client with timeout handling and strict 1024-dimension response validation.
- `runtime/test_embeddings.py` validates vector count, ordering, dimensions, indexes, finite values and the BGE-M3 request format.
- Supabase has the `extensions.vector` extension, a 1024-dimensional `user_memory_embeddings` table, owner-bound foreign key, HNSW cosine index, RLS owner-read policy and `search_user_memories_semantic` RPC.
- The semantic RPC is `SECURITY INVOKER` and filters by `auth.uid()`; browser users cannot insert or modify embedding rows. The service role is reserved for trusted backend writes.
- The Cloudflare Worker generates query embeddings through the authenticated private runtime and calls the semantic RPC with the user's access token, preserving RLS. Semantic matches are merged ahead of lexical matches; if the embedder, vector index or RPC is unavailable, the existing lexical path continues.
- The Worker scans up to 200 active memories per user and indexes at most 64 new or changed memories per chat request to bound latency. It reads memory and hash metadata under the user's access token, then uses the service-role key only for trusted embedding upserts. SHA-256 content hashes make indexing idempotent; changed content is re-embedded, and deleted memories cascade through the foreign key.
- Full-text retrieval remains unchanged as the fallback. The production vector table remains empty until the private NIM profile is deployed and a user chat triggers indexing.

## Remaining validation gates

1. Start the `nvidia-embedding` Compose profile on a supported NVIDIA GPU host and verify `/v1/health/ready`, `/v1/models`, and one 1024-dimensional BGE-M3 embedding.
2. Run an end-to-end test with a real authenticated user: memory indexing, query embedding, semantic RPC, update/re-index, archive filtering and deletion cascade.
3. Add explicit cross-user isolation tests for vector reads, trusted writes and semantic RPC calls.
4. Benchmark English, Russian and Tajik separately. BGE-M3 includes `tg` in its published training-language list, but that is not a substitute for measured retrieval quality.

## Resource and deployment constraints

Embedding NIM requires a supported NVIDIA GPU host, NVIDIA Container Toolkit and private network connectivity. Cloudflare Workers and the user's Android Mali GPU are not NIM inference hosts. No GPU host, NIM container or model weights are currently deployed. Keep NGC credentials and runtime tokens out of the browser.
