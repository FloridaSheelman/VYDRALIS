alter table public.user_memory_embeddings
  add column if not exists content_hash text not null default repeat('0', 64);

alter table public.user_memory_embeddings
  drop constraint if exists user_memory_embeddings_content_hash_check;
alter table public.user_memory_embeddings
  add constraint user_memory_embeddings_content_hash_check
  check (content_hash ~ '^[0-9a-f]{64}$');
