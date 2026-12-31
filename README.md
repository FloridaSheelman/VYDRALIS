# VYDRALIS

A multilingual AI platform foundation, developed in stages.

## Repository layout

- `web/` — static, mobile-first frontend served by the Cloudflare Worker Assets binding.
- `src/index.ts` — Cloudflare Worker API.
- `supabase/schema.sql` — PostgreSQL schema, row-level security, full-text memory retrieval and per-user rate limiting.
- `runtime/` — self-hosted llama.cpp inference adapter, Docker Compose, Cloudflare Tunnel and multilingual smoke test.

## Current foundation

- Supabase Auth email/password registration and sign-in.
- Per-user profile, conversation and user-message storage.
- Row-level security policies isolating each user's records.
- Cloudflare Worker deployment serving the website assets and API routes.
- `GET /health`, authenticated `GET /api/me`, `GET /api/brain/status`, and authenticated `POST /api/brain/chat` endpoints.
- Responsive landing page and workspace with 17 complete UI locales: English, Russian, Tajik, Spanish, French, German, Brazilian Portuguese, Simplified Chinese, Turkish, Indonesian, Japanese, Korean, Hindi, Italian, Dutch, Arabic and Hebrew.
- User-owned long-term memory, consent-gated suggestion review, deduplication and RLS-scoped full-text retrieval.
- Brain gateway rate limit (20 requests/minute/user), private-runtime health verification and optional assistant-history persistence.

The self-hosted runtime adapter is implemented, but no model weights or inference host are currently deployed. The product does not fabricate AI responses.

## Live deployment

The current Worker deployment is:

`https://vydralis.yatimovumar516-cc1.workers.dev`

GitHub repository: `FloridaSheelman/VYDRALIS`  
Production branch: `main`

GitHub Actions currently runs repository validation on pushes to `main`. Cloudflare deployment is managed separately; the latest deployment is not automatically confirmed by this repository check.

## VYDRALIS JARVIS mobile app

An installable, mobile-first PWA is available in `web/jarvis/`. It reuses the existing Supabase authentication, RLS-protected conversation storage and private `/api/brain/chat` gateway. Open `/jarvis/` on the deployed Worker and install it from the Android Chrome menu. The private inference runtime must be deployed and healthy before AI replies are available. See [`web/jarvis/README.md`](web/jarvis/README.md).

## Worker configuration

The website and API are deployed together using `wrangler.toml`. Configure these Worker variables in Cloudflare:

- `SUPABASE_URL` — Supabase project URL.
- `SUPABASE_ANON_KEY` — Supabase publishable key (safe for client use; never use a service-role/secret key).
- `PUBLIC_SITE_URL` — exact deployed origin: `https://vydralis.yatimovumar516-cc1.workers.dev`.

The API's CORS policy only allows the exact configured site origin. The frontend communicates directly with Supabase Auth and PostgREST; the Worker `/api/me` endpoint is available for server-side session verification.

## Security

Never commit service-role keys, database passwords, JWT secrets, or other server secrets. Browser code may contain only the Supabase publishable key. Row-level security is the access-control boundary for user data.

## VYDRALIS Brain

The private inference gateway contract, request validation, session verification, and conversation ownership checks are documented in [`docs/BRAIN_RUNTIME.md`](docs/BRAIN_RUNTIME.md). The repository now includes a local llama.cpp adapter and deployment guides, but model weights and a runtime host still need to be provisioned. Configure `BRAIN_RUNTIME_URL`, `BRAIN_RUNTIME_TOKEN` and `SUPABASE_SERVICE_ROLE_KEY` as Cloudflare Worker secrets only after the private runtime is deployed. Do not put these values in the browser or repository.

The semantic-memory path now includes a private embedding endpoint, RLS-scoped pgvector search, and idempotent indexing of active user memories. Full-text retrieval remains the fallback until a private NVIDIA embedding NIM and GPU host are provisioned. See [`docs/NVIDIA_NEMO_RETRIEVER_INTEGRATION.md`](docs/NVIDIA_NEMO_RETRIEVER_INTEGRATION.md) for implementation status and remaining validation gates.

## NVIDIA integration

A modular NVIDIA integration architecture is documented in [`docs/NVIDIA_INTEGRATION.md`](docs/NVIDIA_INTEGRATION.md). The private NIM adapter supports an optional NVIDIA inference backend; see [`docs/NVIDIA_NIM_DEPLOYMENT.md`](docs/NVIDIA_NIM_DEPLOYMENT.md) for prerequisites, configuration, startup and end-to-end verification. The private embedding client and staged semantic-memory plan are documented in [NVIDIA NeMo Retriever integration](docs/NVIDIA_NEMO_RETRIEVER_INTEGRATION.md). Speech, video intelligence, GPU acceleration and 3D/OpenUSD remain separate integration stages. No GPU host or NVIDIA service is claimed to be deployed by this documentation change.
