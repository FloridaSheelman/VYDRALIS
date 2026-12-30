# VYDRALIS MEMORY — data model and security

## Scope

The first memory layer is a persistent, per-user store for explicit facts, preferences, goals, project context, and instructions. It is storage infrastructure, not yet an automatic memory-extraction or retrieval engine.

## Table: `public.user_memories`

| Field | Purpose |
|---|---|
| `id` | UUID primary key |
| `user_id` | Owner; defaults to the authenticated user |
| `memory_key` | Stable per-user key; unique within that user's memory |
| `content` | Memory text, 1–4,000 characters |
| `category` | profile, preference, goal, project, fact, instruction |
| `importance` | Integer priority from 1 to 5 |
| `source` | user, conversation, or import |
| `is_active` | Allows a memory to be disabled without deleting it |
| `created_at`, `updated_at` | Timestamps |

## Security

- Row Level Security is enabled.
- SELECT, INSERT, UPDATE, and DELETE policies all require `auth.uid() = user_id`.
- UPDATE checks ownership both before and after the update, preventing reassignment to another user.
- The `authenticated` role has explicit table grants; `anon` has none.
- No service-role key is exposed to the browser.
- A user can only create, read, edit, or delete their own memory rows.

## Current limitations

- The database table is deployed and its RLS/grants have been verified.
- Automatic memory extraction from chats is not implemented yet.
- The Brain gateway does not yet retrieve these memories or inject them into inference context.
- Memory management UI and user-facing controls are not implemented yet.
- Application-level quotas and abuse throttling must be added before broad public launch.
- The table is explicitly granted to authenticated users so the Data API can reach it even where new public tables are not exposed automatically.

## Next implementation steps

1. Add authenticated memory API operations with strict input validation.
2. Retrieve a small, ranked memory set for the authenticated user and pass it to the private Brain runtime.
3. Add user controls to inspect, edit, disable, and delete saved memories.
4. Add explicit consent and transparent rules before automatic extraction from conversation content.
