# NVIDIA NeMo Retriever and semantic memory integration

## Decision

Use the current NVIDIA NeMo Retriever components as an optional private document-ingestion and retrieval path. Do not adopt the legacy NVIDIA RAG Blueprint repository as a new production dependency: its upstream repository now carries a deprecation notice. NeMo Retriever remains documented as an active modular library and NIM-backed service family.

Official references:
- NeMo Retriever overview: https://docs.nvidia.com/nemo/retriever/latest/index.html
- NeMo Retriever 26.3 overview: https://docs.nvidia.com/nemo/retriever/26.3.0/index.html
- NeMo Retriever supported content types: https://docs.nvidia.com/nemo/retriever/26.5.0/extraction/overview/

## Current VYDRALIS baseline

The Brain gateway currently retrieves up to ten active memories using Supabase RLS-scoped PostgreSQL full-text search, then applies a bounded importance/recency fallback. This is lexical retrieval, not semantic vector search. Per-user memory ownership and Supabase RLS are the authorization boundary and must remain authoritative.

## Newly added private embedding route contract

The runtime now exposes configuration helpers:
- `NVIDIA_NIM_EMBEDDING_URL` — private HTTP service address, for example `http://nim-embedding:8000`.
- `NVIDIA_NIM_EMBEDDING_MODEL` — exact embedding model identifier returned by the service.

Both values are mandatory before an embedding request can be made. The endpoint is restricted to an allow-listed private host; public hosted model-provider URLs are rejected. This change adds routing/configuration and unit coverage only. It does not yet create embeddings, alter the database, or change production memory retrieval.

## Next implementation gates

1. Confirm the selected embedding NIM model's vector dimension, pooling/normalization behavior, maximum input length, license and GPU requirements.
2. Add a private embedding client with bounded batch size, timeout, response-shape validation and no public-provider fallback.
3. Choose and migrate a vector storage design only after the model dimension is fixed. Preserve one owner ID per row and enforce RLS on every read/write; never rely on a client-supplied owner ID.
4. Add semantic retrieval as a hybrid path alongside existing lexical search, with lexical fallback if the private embedding service is unavailable.
5. Add isolation tests proving user A cannot retrieve user B's vectors, including through filters, reranking, caches and background ingestion.
6. Benchmark Russian, Tajik and English separately before enabling semantic retrieval in production.

## Resource and deployment constraints

NIM embedding inference requires a supported NVIDIA GPU host and an accessible model/container. The Cloudflare Worker and Android Mali GPU are not NIM inference hosts. Keep embedding NIM private on the Brain runtime network. Do not expose NGC credentials or service tokens to the browser.
