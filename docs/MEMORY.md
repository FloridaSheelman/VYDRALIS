# VYDRALIS MEMORY — data model and security

## Scope and current implementation

The memory layer stores explicit, per-user facts, preferences, goals, project context, and instructions. It is not yet an automatic memory-extraction engine. Automatic extraction remains deliberately disabled until a private inference runtime exists and users can explicitly opt in and review proposed records. Users control records through the authenticated workspace.

## Table: public.user_memories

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

- Choose whether future automatic memory suggestions may be generated; the preference is stored per user in `user_memory_settings` and defaults to off.
- This is a consent preference only. No automatic extraction runs until a private inference runtime and review workflow are implemented.

- Create and edit memory records.
- Browse active memories in the workspace.
- Enable Show archived to inspect inactive records.
- Archive or restore a record without losing its content.
- Permanently delete a record on explicit user action.
- The Brain gateway retrieves up to 10 active memories ordered by importance and recency, with per-record and aggregate size limits.

## Security

- Row Level Security is enabled.
- SELECT, INSERT, UPDATE, and DELETE policies require auth.uid() = user_id.
- UPDATE checks ownership both before and after the update, preventing reassignment.
- The authenticated role has explicit table grants; anon has none.
- Browser requests use the user's Supabase access token. No service-role key is exposed to the browser.

## Current limitations

- Memory entries are manually created/imported; automatic extraction, semantic retrieval, deduplication, and conflict resolution are not implemented.
- The Brain gateway passes active memories to the private runtime, but the runtime and model weights are not connected yet.
- A per-user opt-in preference now exists and defaults to off. Automatic extraction and a review queue remain disabled until a private inference runtime and reviewed suggestion workflow exist.
- Application-level quotas and abuse throttling are still required before broad public launch.

## Next steps

1. Implement the private-runtime extraction pipeline and a review-before-save queue; the user opt-in setting is now in place.
2. Add safe deduplication and update proposals rather than silently overwriting user memories.
3. Add usage limits and operational monitoring.
4. Verify the deployed Worker and frontend against the live project.