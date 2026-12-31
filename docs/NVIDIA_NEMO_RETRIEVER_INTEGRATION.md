# NVIDIA NeMo Retriever and semantic memory integration

## Decision

Use private NVIDIA NeMo Retriever components for embeddings and later document ingestion. Do not add the legacy NVIDIA RAG Blueprint repository as a production dependency: its upstream repository carries a deprecation notice.

## Selected embedding model

The initial model contract is `nvidia/llama-nemotron-embed-1b-v2`, with a **1024-dimensional Matryoshka output**. NVIDIA documents configurable dimensions of 384, 512, 768, 1024 and 2048, with an 8192-token maximum sequence length. The model card lists 26 evaluated languages, including Russian but **not Tajik**. Tajik retrieval therefore remains unqualified and must retain lexical fallback until a Tajik-specific benchmark proves acceptable quality.

Official references:
- Model/API specification: https://docs.api.nvidia.com/nim/reference/nvidia-llama-nemotron-embed-1b-v2
- NeMo Retriever embedding NIM support matrix: https://docs.nvidia.com/nim/nemo-retriever/embedding/2.2/support-matrix.html
- Supabase pgvector and vector similarity: https://supabase.com/docs/guides/database/extensions/pgvector
- Supabase HNSW indexes: https://supabase.com/docs/guides/ai/vector-indexes/hnsw-indexes

## Implemented so far

- The Brain runtime has a private NIM embedding route contract. It requires an allow-listed private host and an explicit model identifier; public hosted model endpoints are rejected.
- `runtime/embeddings.py` implements a bounded private embeddings client with timeout handling and strict response validation.
- `runtime/test_embeddings.py` validates vector count, ordering, dimensions, indexes and finite numeric values.
- Supabase now has the `extensions.vector` extension, a 1024-dimensional `user_memory_embeddings` table, owner-bound foreign key, HNSW cosine index, RLS owner-read policy and `search_user_memories_semantic` RPC.
- The semantic RPC is `SECURITY INVOKER` and filters by `auth.uid()`; browser users cannot insert or modify embedding rows. The service role is reserved for trusted backend writes.
- The Cloudflare Worker now generates query embeddings through the authenticated private runtime and calls the semantic RPC with the user's access token, preserving RLS. Semantic matches are merged ahead of lexical matches; if the embedder, vector index or RPC is unavailable, the existing lexical path continues.
- The Worker also indexes up to 200 active memories per user using passage embeddings. It reads memory and existing hash metadata under the user's access token, then uses the service-role key only for trusted embedding upserts. SHA-256 content hashes make indexing idempotent; changed memory content is re-embedded, and deleted memories cascade through the foreign key.
- Full-text retrieval remains unchanged as the fallback. The production vector table remains empty until the private NIM runtime is configured and a user chat triggers the indexer.

## Remaining implementation gates

1. Verify the deployed NIM accepts `input_type=query|passage` and `dimensions=1024`; no NIM container or GPU host is connected yet.
2. Add explicit cross-user isolation tests for vector reads, trusted writes and semantic RPC calls.
3. Exercise memory create, update, archive and delete flows against a live NIM-backed runtime; indexing currently runs during chat and covers the newest 200 active memories.
4. Benchmark English, Russian and Tajik separately; do not claim Tajik support based only on Russian or multilingual model marketing.

## Resource and deployment constraints

Embedding NIM requires a supported NVIDIA GPU host and a private network path. Cloudflare Workers and the user's Android Mali GPU are not NIM inference hosts. No NIM container, GPU server or model weights are currently deployed. Keep NGC credentials and runtime tokens out of the browser.
