# VYDRALIS MEMORY — data model and security

## Scope and current implementation

The memory layer stores explicit, per-user facts, preferences, goals, project context, and instructions. It includes a consent-gated proposal pipeline and user review queue. Proposal generation remains inactive until a private inference runtime is connected and verified; users must explicitly opt in and approve every proposed record. Users control records through the authenticated workspace.

## Tables

### `public.user_memory_settings`
Stores the user's explicit `auto_suggestions_enabled` preference. It defaults to false and is readable/writable only by that user.

### `public.user_memory_suggestions`
Stores proposed records with source conversation, optional source message, category, importance, pending/approved/dismissed status and review timestamp. The Worker is the only writer for new proposals; authenticated users can read and update only their own rows.

### `public.user_memories`

| Field | Purpose |
|---|---|
| id | UUID primary key |
| user_id | Owner; defaults to the authenticated user |
| memory_key | Stable per-user key; unique within that user's memory |
| content | Memory text, 1–4,000 characters |
| category | profile, preference, goal, project, fact, or instruction |
| importance | Integer priority from 1 to 5 |
| source | user, conversation, or import |
| is_active | Allows a memory to be archived and restored without deleting it |
| created_at, updated_at | Timestamps |

## User controls

- Per-user opt-in for future automatic suggestions is stored in `user_memory_settings` and defaults to off.
- When the user has opted in, the private Brain runtime may return up to three proposed memories per reply. The Worker validates and stores them as pending suggestions using the server-only service role key.
- The Worker deduplicates proposals against active memories, existing pending suggestions and the current batch; a partial unique index prevents duplicate pending keys. Users can review pending suggestions, approve them through an atomic RLS-respecting database function, or dismiss them. Suggestions never become long-term memories without explicit approval.

- Choose whether future automatic memory suggestions may be generated; the preference is stored per user in `user_memory_settings` and defaults to off.
- This is a consent preference only. No automatic extraction runs until a private inference runtime and review workflow are implemented.

- Create and edit memory records.
- Browse active memories in the workspace.
- Enable Show archived to inspect inactive records.
- Archive or restore a record without losing its content.
- Permanently delete a record on explicit user action.
- The Brain gateway retrieves up to 10 active memories through RLS-scoped full-text search, with importance/recency fallback and per-record/aggregate size limits.

## Security

- Row Level Security is enabled.
- SELECT, INSERT, UPDATE, and DELETE policies require auth.uid() = user_id.
- UPDATE checks ownership both before and after the update, preventing reassignment.
- The authenticated role has explicit table grants; anon has none.
- Browser requests use the user's Supabase access token. No service-role key is exposed to the browser.

## Current limitations

- RLS-scoped full-text retrieval uses PostgreSQL `websearch_to_tsquery` and a GIN index. When full-text search finds no match, a bounded exact-substring fallback helps languages such as Chinese and Japanese that are not segmented by PostgreSQL's `simple` text configuration. This remains lexical retrieval, not semantic embedding search. Semantic retrieval and conflict resolution are not implemented. Proposal deduplication against existing active/archived memories and pending suggestion keys is implemented, with case-insensitive unique indexes as a database backstop.
- Suggestion generation requires a connected private runtime that honors `memory_suggestions_enabled`; it is not active in production until such a runtime is connected and verified.
- The Brain gateway passes active memories to the private runtime, but the runtime and model weights are not connected yet.
- A per-user opt-in preference defaults to off. The review queue and approval workflow are implemented; only proposal generation awaits the private inference runtime.
- Per-user Brain requests are limited to 20 per minute. Global service-level quotas, monitoring and abuse response are still required before broad public launch.

## Next steps

1. Connect and verify a private runtime that can return structured memory suggestions; the consent gate, pending queue and review-before-save workflow are implemented.
2. Add semantic embedding retrieval, semantic deduplication and explicit update proposals.
3. Add usage limits and operational monitoring.
4. Verify the deployed Worker and frontend against the live project.