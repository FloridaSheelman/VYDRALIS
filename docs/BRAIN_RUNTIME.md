# VYDRALIS BRAIN — private runtime contract

## Current state

The Worker now exposes an authenticated gateway for a separately hosted, private inference runtime. No model is bundled into the Cloudflare Worker, and no AI answer is generated when the runtime is absent. This is an integration boundary, not a claim that a proprietary foundation model has already been trained.

## Runtime configuration

Configure these as **Cloudflare Worker secrets/variables**, never in `web/config.js` or Git:

- `BRAIN_RUNTIME_URL`: HTTPS base URL of the private inference service.
- `BRAIN_RUNTIME_TOKEN`: bearer token used only between the Worker and that runtime.
- `SUPABASE_SERVICE_ROLE_KEY`: optional Supabase service-role secret used only by the Worker to persist assistant messages after session and conversation ownership are verified. Never put this key in browser code or Git.

The runtime must be controlled by the VYDRALIS project. No third-party model provider is selected or called by this gateway.

## Runtime endpoint

The Worker sends:

`POST {BRAIN_RUNTIME_URL}/v1/generate`

Every request includes `task: "chat"` and a `routing` object with policy `private_runtime_only`, requested capability `conversation`, and `external_providers_allowed: false`. This is a single private-runtime route, not yet a multi-model router. The status endpoint performs a 3-second authenticated HTTPS health probe against `GET /health`. The self-hosted adapter returns healthy only after one authenticated real model generation has succeeded. The Worker sets `responseGenerationAvailable` and `generationVerified` only when the health response explicitly reports `generationVerified: true`.

Headers:
- `content-type: application/json`
- `authorization: Bearer <BRAIN_RUNTIME_TOKEN>`

Body:
```json
{
  "task": "chat",
  "routing": {
    "policy": "private_runtime_only",
    "requested_capability": "conversation",
    "external_providers_allowed": false
  },
  "input": "Latest user message",
  "messages": [
    { "role": "user", "content": "Earlier user message" },
    { "role": "assistant", "content": "Earlier assistant response" }
  ],
  "memories": [
    { "key": "language", "category": "preference", "content": "Reply in Russian", "importance": 5 }
  ],
  "memory_suggestions_enabled": false,
  "preferred_language": "ru-RU",
  "conversation_id": "UUID",
  "user_id": "UUID"
}
```

Expected response:
```json
{
  "output": "Generated response",
  "memory_suggestions": [
    { "memory_key": "preferred_language", "content": "Prefers Russian", "category": "preference", "importance": 4 }
  ]
}
```

The runtime should return UTF-8 JSON and complete within 25 seconds. The Worker caps accepted input at 8,000 characters and returned output at 24,000 characters. The Worker also enforces an atomic per-user quota of 20 Brain requests per minute using append-only, RLS-protected request events and a transaction-locked database trigger. Users can insert only their own events; timestamps are database-generated, and users cannot update or delete events. Old events are pruned after one day. Quota checks fail closed if the database cannot verify them.

## Public API

### `GET /api/brain/status`

Checks whether runtime settings are present and, when configured, probes the private runtime's HTTPS `/health` endpoint with a 3-second timeout. The self-hosted adapter returns healthy only after one real inference request has succeeded. It does not disclose the runtime URL, token, model weights, or private configuration.

### `POST /api/brain/chat`

Requires `Authorization: Bearer <Supabase access token>` and JSON:

```json
{
  "message": "Hello",
  "conversationId": "UUID"
}
```

Before forwarding, the Worker verifies the Supabase session and confirms that the conversation belongs to the authenticated user. It then retrieves up to 12 recent messages from that same conversation, scoped to the same user and protected by Supabase RLS. The conversation context is sent oldest-first, with per-message and aggregate size limits. The gateway also loads the user's saved preferred locale from `user_profiles` when available and passes it as an optional response-language hint. It searches active memories with the user's query using RLS-scoped PostgreSQL full-text search (maximum 10 results), then falls back to importance/recency when no terms match. Each memory is capped at 1,200 characters and the total context at 6,000 characters. It reads the per-user `user_memory_settings.auto_suggestions_enabled` flag with the user access token and fails closed if consent cannot be verified. When the flag is true, it sends `memory_suggestions_enabled: true` to the private runtime. The runtime may return up to three structured `memory_suggestions`; the Worker validates each proposal and writes it as `pending` using the server-only service-role secret. Suggestions are not automatically promoted to long-term memory. Requests without a configured private runtime return HTTP 503; no placeholder or fabricated AI response is returned. When `SUPABASE_SERVICE_ROLE_KEY` is configured, the Worker stores the assistant response in the verified user's conversation. The response includes `historySaved: true` only when the insert succeeds, plus `memorySuggestionsPending` with the number of proposals saved for user review. Without the secret, inference can return a reply but history is not saved (`historySaved: false`).

## Memory integration status

A separate `public.user_memories` table now stores user-owned long-term memory records with row-level security. The Brain gateway now loads up to 10 active memories for the authenticated user and passes them to the runtime in a separate `memories` array. See `docs/MEMORY.md`.

## Self-hosted runtime implementation

The repository now contains `runtime/`, a FastAPI adapter with a private task router for chat, code, translation and planning. It runs local GGUF models through llama.cpp, validates the private bearer token, forwards conversation and memory context, and returns the documented `{ output, memory_suggestions }` contract. Unconfigured task routes fall back only to the private chat model, and external model-provider hosts are rejected. Qwen3 thinking mode is enabled with a 512-token reasoning budget, and llama.cpp separates reasoning metadata from the final structured answer; only final content is returned to the Worker. A strict JSON Schema validates the response and limits memory suggestions to three bounded, categorized proposals. It includes Docker Compose, an optional Cloudflare Tunnel sidecar, Python tests and a multilingual runtime smoke test for English, Russian, Tajik, Spanish, French, German, Brazilian Portuguese, Simplified Chinese, Turkish, Indonesian, Japanese, Korean, Hindi, Italian, Dutch, Arabic and Hebrew. See `runtime/README.md` for setup. The starter model is an open-weight Qwen3 0.6B GGUF download; it is not a VYDRALIS-trained proprietary model.

The Worker currently exposes chat. The internal router also defines `code`, `translate` and `plan` tasks for future modules; they fall back to the private chat model until separate local model services are provisioned.

## Important current limitations

- Memory suggestion generation is consent-gated and implemented in the gateway, but it only runs when the private runtime is connected and returns the documented structured `memory_suggestions` array. The user must approve each suggestion before it becomes a saved memory.

- The inference runtime and model weights are not connected yet.
- Assistant history persistence is implemented in the Worker, but requires the `SUPABASE_SERVICE_ROLE_KEY` Worker secret and post-deployment verification.
- Cloudflare deployment of the latest Worker source has not been confirmed.
- A future persistence path must preserve user ownership and must not expose service-role credentials to the browser.
