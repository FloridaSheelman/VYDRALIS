-- Semantic-memory RLS and cross-user isolation regression test.
-- Run with: supabase test db
-- All fixtures are rolled back; no production data is retained.

begin;
select plan(13);

insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
values
  ('a1111111-1111-4111-8111-111111111111', 'authenticated', 'authenticated', 'semantic-owner-a@test.invalid', '', now(), now(), now()),
  ('b2222222-2222-4222-8222-222222222222', 'authenticated', 'authenticated', 'semantic-owner-b@test.invalid', '', now(), now(), now());

insert into public.user_memories (
  id, user_id, memory_key, content, category, importance, source, is_active
)
values
  ('c3333333-3333-4333-8333-333333333333',
   'a1111111-1111-4111-8111-111111111111',
   'rls-isolation-fixture',
   'Private semantic memory owned by test user A',
   'fact', 5, 'user', true);

insert into public.user_memory_embeddings (memory_id, user_id, embedding, model_id)
values (
  'c3333333-3333-4333-8333-333333333333',
  'a1111111-1111-4111-8111-111111111111',
  ('[1,' || array_to_string(array_fill(0::real, array[1023]), ',') || ']')::extensions.vector(1024),
  'nvidia/Nemotron-3.5-Embed-1B-BF16'
);

select ok(
  has_table_privilege('authenticated', 'public.user_memory_embeddings', 'select'),
  'authenticated users may read through owner-scoped RLS'
);
select ok(
  not has_table_privilege('authenticated', 'public.user_memory_embeddings', 'insert'),
  'authenticated users cannot insert embedding rows directly'
);
select ok(
  not has_table_privilege('authenticated', 'public.user_memory_embeddings', 'update'),
  'authenticated users cannot update embedding rows directly'
);
select ok(
  not has_table_privilege('authenticated', 'public.user_memory_embeddings', 'delete'),
  'authenticated users cannot delete embedding rows directly'
);
select ok(
  not has_table_privilege('anon', 'public.user_memory_embeddings', 'select'),
  'anonymous users cannot read embedding rows'
);
select ok(
  has_function_privilege(
    'authenticated',
    'public.search_user_memories_semantic(extensions.vector,integer)',
    'execute'
  ),
  'authenticated users may execute semantic search'
);
select ok(
  not has_function_privilege(
    'anon',
    'public.search_user_memories_semantic(extensions.vector,integer)',
    'execute'
  ),
  'anonymous users cannot execute semantic search'
);

set local role authenticated;
set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111111111';

select is(
  (select count(*)::integer from public.user_memory_embeddings),
  1,
  'user A reads their own embedding'
);
select is(
  (select count(*)::integer
   from public.search_user_memories_semantic(
     ('[1,' || array_to_string(array_fill(0::real, array[1023]), ',') || ']')::extensions.vector(1024),
     10
   )),
  1,
  'user A semantic search returns their own memory'
);
select is(
  (select count(*)::integer from public.user_memories),
  1,
  'user A reads their own source memory'
);

set local request.jwt.claim.sub = 'b2222222-2222-4222-8222-222222222222';

select is(
  (select count(*)::integer from public.user_memory_embeddings),
  0,
  'user B cannot read user A embeddings'
);
select is(
  (select count(*)::integer from public.user_memories),
  0,
  'user B cannot read user A source memories'
);
select is(
  (select count(*)::integer
   from public.search_user_memories_semantic(
     ('[1,' || array_to_string(array_fill(0::real, array[1023]), ',') || ']')::extensions.vector(1024),
     10
   )),
  0,
  'user B semantic search cannot return user A memories'
);

select * from finish();
rollback;
