import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const schema = await readFile(new URL("../supabase/schema.sql", import.meta.url), "utf8");
const migrations = [
  "20261230173800_create_user_memories.sql",
  "20261231003000_create_user_memory_settings.sql",
  "20261231004500_create_user_memory_suggestions.sql",
  "20261231010000_add_memory_suggestion_approval_rpc.sql",
  "20261231013000_use_rls_rate_limit_events.sql",
  "20261231020000_add_full_text_memory_retrieval.sql",
  "20261231021000_prune_brain_request_events.sql",
  "20261231022000_add_case_insensitive_memory_key_indexes.sql",
  "20261231023000_multilingual_memory_search_fallback.sql",
  "20261231120002_add_semantic_user_memory.sql",
  "20261231120036_add_semantic_memory_fk_index.sql",
  "20261231120518_add_memory_embedding_content_hash.sql",
  "20261231120840_switch_semantic_memory_to_bge_m3.sql",
  "20261231141629_add_atomic_semantic_memory_cleanup.sql",
  "20261231141832_switch_to_nemotron_35_embed_1b.sql",
  "20261231142241_serialize_semantic_cleanup_with_memory_state_changes.sql",
  "20261231144835_add_private_visual_memory_storage.sql"
];
const migrationContents = await Promise.all(migrations.map(name =>
  readFile(new URL("../supabase/migrations/" + name, import.meta.url), "utf8")
));

assert.equal((schema.match(/\$\$/g) || []).length % 2, 0, "SQL dollar-quoted function blocks must be paired");
for (const table of ["user_memories", "user_memory_settings", "user_memory_suggestions", "brain_request_events"]) {
  assert.match(schema, new RegExp("create table if not exists public\." + table), table + " must be in bootstrap schema");
  assert.match(schema, new RegExp("alter table public\." + table + " enable row level security"), table + " must enable RLS");
}
assert.match(schema, /grant update \(status, reviewed_at\) on public\.user_memory_suggestions to authenticated/);
assert.match(schema, /grant insert \(user_id\) on public\.brain_request_events to authenticated/);
assert.match(schema, /create or replace function public\.approve_user_memory_suggestion[\s\S]*?security invoker[\s\S]*?set search_path = ''/);
assert.match(schema, /create or replace function public\.enforce_brain_request_rate_limit[\s\S]*?set search_path = ''/);
assert.doesNotMatch(schema, /create or replace function public\.consume_brain_request/);
assert.match(schema, /brain_rate_limit_exceeded/);
assert.match(schema, /pg_advisory_xact_lock/);
assert.match(schema, /prune_brain_request_events/);
assert.match(migrationContents[6], /prune_brain_request_events/);
assert.match(migrationContents[7], /user_memories_user_memory_key_ci_uidx/);
assert.match(migrationContents[7], /user_memory_suggestions_pending_key_uidx/);
assert.match(migrationContents[7], /user_memory_suggestions_pending_key_ci_uidx/);
assert.match(schema, /user_memories_search_vector_idx/);
assert.match(schema, /user_memory_suggestions_pending_key_uidx/);
assert.match(schema, /user_memories_user_memory_key_ci_uidx/);
assert.match(schema, /user_memory_suggestions_pending_key_ci_uidx/);
assert.match(schema, /search_user_memories/);
assert.match(schema, /user_memory_embeddings/);
assert.match(schema, /search_user_memories_semantic/);
assert.match(schema, /vector\(1024\)/);
assert.match(migrationContents[9], /user_memory_embeddings_select_own/);
assert.match(migrationContents[9], /for select to authenticated/);
assert.match(migrationContents[9], /revoke insert, update, delete/);
assert.match(migrationContents[9], /grant all on public\.user_memory_embeddings to service_role/);
assert.match(migrationContents[9], /security invoker/);
assert.match(migrationContents[9], /OPERATOR\(extensions\.<=>\)/);
assert.match(migrationContents[9], /vector\(1024\)/);
assert.match(schema, /user_memory_embeddings_memory_owner_idx/);
assert.match(migrationContents[10], /user_memory_embeddings_memory_owner_idx/);
assert.match(migrationContents[11], /content_hash/);
assert.match(schema, /content_hash text not null/);
assert.ok(migrationContents[14].includes("nvidia/Nemotron-3.5-Embed-1B-BF16"));
assert.ok(schema.includes("model_id = 'nvidia/Nemotron-3.5-Embed-1B-BF16'"));
assert.match(migrationContents[13], /delete_stale_user_memory_embeddings/);
assert.match(migrationContents[13], /security invoker/);
assert.match(migrationContents[13], /m\.is_active is true/);
assert.match(migrationContents[13], /revoke all on function[\s\S]*?from public, anon, authenticated/);
assert.match(migrationContents[13], /grant execute on function[\s\S]*?to service_role/);
assert.match(schema, /delete_stale_user_memory_embeddings/);
assert.match(migrationContents[15], /lock_user_memory_semantic_cleanup/);
assert.match(migrationContents[15], /pg_advisory_xact_lock/);
assert.match(migrationContents[15], /user_memories_semantic_cleanup_lock/);
assert.match(migrationContents[15], /m\.is_active is true/);
assert.match(schema, /pg_catalog\.strpos/);
assert.match(migrationContents[8], /pg_catalog\.strpos/);
assert.match(migrationContents[5], /websearch_to_tsquery/);
assert.ok(schema.includes("create table if not exists public.visual_memory_assets"));
assert.match(schema, /visual_memory_assets_owner_path_check/);
assert.match(schema, /vydralis-visual-memory/);
assert.match(schema, /visual_memory_assets_select_own/);
assert.match(schema, /vydralis_visual_memory_insert_own/);
assert.match(migrationContents[16], /file_size_limit/);
assert.match(migrationContents[16], /public = false/);
assert.ok(migrationContents[16].includes("storage.foldername(name)"));
assert.ok(migrationContents[16].includes("auth.uid()"));
assert.ok(migrationContents[16].includes("mime_type in ('image/jpeg', 'image/png', 'image/webp')"));
assert.match(migrationContents[16], /byte_size between 1 and 10485760/);
assert.ok(migrationContents.every(Boolean), "All production migrations must exist");
const semanticRlsTest = await readFile(new URL("../supabase/tests/user_memory_embeddings_rls_test.sql", import.meta.url), "utf8");
assert.ok(semanticRlsTest.includes("select plan(13);"), "Semantic memory RLS suite must keep its assertion plan explicit");
assert.match(semanticRlsTest, /not has_table_privilege\('authenticated', 'public\.user_memory_embeddings', 'insert'\)/);
assert.match(semanticRlsTest, /not has_table_privilege\('authenticated', 'public\.user_memory_embeddings', 'update'\)/);
assert.match(semanticRlsTest, /not has_table_privilege\('authenticated', 'public\.user_memory_embeddings', 'delete'\)/);
assert.match(semanticRlsTest, /not has_function_privilege\([\s\S]*?'anon'[\s\S]*?'execute'/);
assert.match(semanticRlsTest, /user B cannot read user A embeddings/);
assert.match(semanticRlsTest, /user B cannot read user A source memories/);
assert.match(semanticRlsTest, /user B semantic search cannot return user A memories/);
assert.match(semanticRlsTest, /rollback;/, "RLS fixtures must be rolled back");
assert.match(migrationContents[2], /user_memory_suggestions_select_own/);
assert.match(migrationContents[3], /approve_user_memory_suggestion/);
assert.match(migrationContents[4], /brain_request_events/);


const semanticCleanupTest = await readFile(new URL("../supabase/tests/user_memory_embedding_cleanup_test.sql", import.meta.url), "utf8");
assert.ok(semanticCleanupTest.includes("select plan(7);"), "Atomic cleanup pgTAP suite must keep its assertion plan explicit");
assert.match(semanticCleanupTest, /memory active-state updates share the semantic cleanup lock/);
assert.match(semanticCleanupTest, /service_role can run atomic cleanup/);
assert.match(semanticCleanupTest, /authenticated users cannot run atomic cleanup/);
assert.match(semanticCleanupTest, /anonymous users cannot run atomic cleanup/);
assert.match(semanticCleanupTest, /active memory vector survives cleanup/);
assert.match(semanticCleanupTest, /archived memory vector is removed/);

const semanticSearch = migrationContents[14];
for (const [label, sql] of [["final migration", semanticSearch], ["bootstrap schema", schema]]) {
  const functionStart = sql.lastIndexOf("create or replace function public.search_user_memories_semantic(");
  assert.notEqual(functionStart, -1, label + " must define semantic memory search");
  const functionSql = sql.slice(functionStart);
  assert.match(functionSql, /language sql[\s\S]*?stable[\s\S]*?security invoker/, label + " semantic search must run with caller privileges");
  assert.match(functionSql, /e\.user_id = \(select auth\.uid\(\)\)/, label + " must scope embedding rows to the authenticated owner");
  assert.match(functionSql, /m\.user_id = \(select auth\.uid\(\)\)/, label + " must scope joined memory rows to the authenticated owner");
  assert.match(functionSql, /m\.is_active = true/, label + " must exclude archived memories");
  assert.match(functionSql, /e\.model_id = 'nvidia\/Nemotron-3.5-Embed-1B-BF16'/, label + " must filter vectors to the active embedding model");
  assert.match(functionSql, /limit greatest\(1, least\(coalesce\(result_limit, 10\), 10\)\)/, label + " must cap semantic search results");
}

console.log("Database schema and migration checks passed.");
