# VYDRALIS project status — 2026-12-31

This file records verified implementation state. A code commit, mock test or CI pass is not proof that a production feature is live.

## Stage 2 — VYDRALIS BRAIN — 🟡 Incomplete

Implemented in source:
- Authenticated Worker gateway with conversation ownership checks.
- Bounded conversation and memory context.
- Private-runtime-only routing; no hosted AI-provider fallback.
- Per-user limit of 20 Brain requests per minute, enforced in PostgreSQL.
- Server-side assistant-history persistence path.
- Runtime health probe with generation verification.
- Self-hosted FastAPI + llama.cpp adapter.
- Private task router for chat, code, translation and planning; specialized routes fall back only to the private chat model.
- External/public model hosts rejected by the runtime router.
- Qwen3 thinking mode, bounded reasoning budget and strict JSON response schema.
- Multilingual runtime smoke-test script.

Not complete:
- No model weights have been downloaded to a production host.
- No private inference host is deployed or connected to the Worker.
- No live end-to-end generation has been verified through the deployed Worker.
- Code, translation and planning are not yet exposed as separate Worker APIs.

## Stage 3 — MEMORY — 🟡 Incomplete

Implemented and deployed to Supabase:
- User-owned memory table with RLS and case-insensitive unique memory keys.
- Add, edit, archive, restore and delete UI.
- Per-user memory-suggestion consent, default off.
- Pending suggestion queue and review UI.
- Approval RPC that saves only after user approval.
- Case-insensitive deduplication against existing active/archived memories and pending suggestions.
- PostgreSQL full-text search with CJK exact-substring fallback.
- Brain context retrieval and size limits.

Not complete:
- Automatic suggestion generation cannot run until the private Brain runtime is connected and verified.
- Semantic embedding retrieval and conflict/update proposals are not implemented.
- The complete suggestion flow has not been verified end-to-end against a live authenticated Worker request.

## Stage 4 — LANGUAGE — 🟡 Incomplete

Implemented:
- 17 complete landing-page and workspace UI dictionaries: English, Russian, Tajik, Spanish, French, German, Brazilian Portuguese, Simplified Chinese, Turkish, Indonesian, Japanese, Korean, Hindi, Italian, Dutch, Arabic and Hebrew.
- Browser detection, saved profile preference and region-aware locale formatting.
- Date, number, currency and relative-time formatting.
- Brain response-language hint.
- Local runtime smoke tests for the same 17 languages.
- CJK memory-search substring fallback.

Not complete:
- 100+ translated UI languages are not available yet.
- Arabic and Hebrew RTL UI layouts are enabled; other RTL locales are not yet enabled.
- The model's advertised 100+ language capability has not been verified in VYDRALIS because the inference host is not deployed.
- Some less-common API errors and generated conversation labels remain English.

## Deployment and verification

- Supabase memory/rate-limit schema, indexes and search functions are deployed and inspected.
- Supabase security advisor has no new application security findings; the remaining leaked-password-protection recommendation is a paid-tier feature and has not been enabled.
- GitHub Actions validates TypeScript, frontend behavior, Brain gateway tests, database schema, Python runtime tests and a Cloudflare Worker dry-run.
- Cloudflare production deployment is a manual GitHub Actions workflow and has not been triggered. It requires GitHub Actions secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
- Production Worker environment secrets still need to be confirmed: `SUPABASE_SERVICE_ROLE_KEY`, `BRAIN_RUNTIME_URL`, and `BRAIN_RUNTIME_TOKEN`.
- The private inference host and model weights still need provisioning. A domain-free Cloudflare Quick Tunnel profile is available for temporary testing; its URL changes after a restart.

## Completion rule

Stages 2, 3 and 4 must remain yellow until their missing runtime, end-to-end and language-coverage checks pass. Do not mark them complete based only on source code or mocked tests.

## NVIDIA integration baseline — 🟢 Architecture documented / 🟡 Runtime integration pending

Completed:
- Added `docs/NVIDIA_INTEGRATION.md` with capability mapping, privacy and tenant-isolation requirements, hardware/cost constraints, and staged integration sequence.
- Linked the architecture from the repository README.

Not complete:
- No NVIDIA GPU host or NIM/Triton, Riva, DeepStream/VSS, Cosmos or Omniverse service has been provisioned or connected.
- No NVIDIA Skills have been installed into an external coding-agent environment by this repository commit.
- Runtime adapters, feature flags, end-to-end tests and production deployment remain future work.

Do not mark NVIDIA runtime integration complete until a real service is connected and verified end-to-end.

### NVIDIA implementation update — 🟡 Adapter implemented / live deployment pending

Implemented in source:
- Optional private NVIDIA NIM inference backend in `runtime/model_router.py`.
- Portable OpenAI-compatible request construction in `runtime/main.py`; llama.cpp-only request options are not sent to NIM.
- Optional GPU-enabled NIM service profile in `runtime/compose.yaml`.
- Example NGC/NIM environment configuration in `runtime/.env.example`.
- Tests for private NIM routing, rejection of public inference hosts and NIM payload compatibility.
- Detailed integration and hardware/license requirements in `docs/NVIDIA_INTEGRATION.md`.

Not complete:
- No NIM container image, NGC key, GPU host or model weights have been provisioned.
- No live NIM inference or production deployment has been verified.
- Riva speech, DeepStream/video intelligence, Cosmos and Omniverse/OpenUSD pipelines remain design/evaluation work.
- NeMo Retriever/RAG Blueprint has not replaced the existing RLS-scoped PostgreSQL memory retrieval.
