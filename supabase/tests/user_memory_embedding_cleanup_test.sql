-- Race-safe cleanup for archived semantic-memory vectors.
-- Run with: supabase test db

begin;
select plan(7);

insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
values (
  'a4444444-4444-4444-8444-444444444444',
  'authenticated', 'authenticated', 'semantic-cleanup@test.invalid', '', now(), now(), now()
);

insert into public.user_memories (id, user_id, memory_key, content, is_active)
values
  ('b5555555-5555-4555-8555-555555555555', 'a4444444-4444-4444-8444-444444444444', 'active_cleanup_fixture', 'Must remain', true),
  ('c6666666-6666-4666-8666-666666666666', 'a4444444-4444-4444-8444-444444444444', 'archived_cleanup_fixture', 'May be removed', false);

insert into public.user_memory_embeddings (memory_id, user_id, embedding, content_hash, model_id)
values
  ('b5555555-5555-4555-8555-555555555555', 'a4444444-4444-4444-8444-444444444444',
   ('[1,' || array_to_string(array_fill(0::real, array[1023]), ',') || ']')::extensions.vector(1024),
   repeat('a', 64), 'nvidia/Nemotron-3.5-Embed-1B-BF16'),
  ('c6666666-6666-4666-8666-666666666666', 'a4444444-4444-4444-8444-444444444444',
   ('[1,' || array_to_string(array_fill(0::real, array[1023]), ',') || ']')::extensions.vector(1024),
   repeat('b', 64), 'nvidia/Nemotron-3.5-Embed-1B-BF16');

select ok(
  exists (
    select 1 from pg_catalog.pg_trigger
    where tgrelid = 'public.user_memories'::regclass
      and tgname = 'user_memories_semantic_cleanup_lock'
      and not tgisinternal
  ),
  'memory active-state updates share the semantic cleanup lock'
);
select ok(
  has_function_privilege('service_role', 'public.delete_stale_user_memory_embeddings(uuid,uuid[])', 'execute'),
  'service_role can run atomic cleanup'
);
select ok(
  not has_function_privilege('authenticated', 'public.delete_stale_user_memory_embeddings(uuid,uuid[])', 'execute'),
  'authenticated users cannot run atomic cleanup'
);
select ok(
  not has_function_privilege('anon', 'public.delete_stale_user_memory_embeddings(uuid,uuid[])', 'execute'),
  'anonymous users cannot run atomic cleanup'
);

set local role service_role;
select is(
  public.delete_stale_user_memory_embeddings(
    'a4444444-4444-4444-8444-444444444444',
    array[
      'b5555555-5555-4555-8555-555555555555'::uuid,
      'c6666666-6666-4666-8666-666666666666'::uuid
    ]
  ),
  1,
  'cleanup deletes only the archived vector from its candidate set'
);
select is(
  (select count(*)::integer from public.user_memory_embeddings
   where memory_id = 'b5555555-5555-4555-8555-555555555555'),
  1,
  'active memory vector survives cleanup'
);
select is(
  (select count(*)::integer from public.user_memory_embeddings
   where memory_id = 'c6666666-6666-4666-8666-666666666666'),
  0,
  'archived memory vector is removed'
);

select * from finish();
rollback;
