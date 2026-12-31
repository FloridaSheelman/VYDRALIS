create index if not exists user_memory_embeddings_memory_owner_idx
  on public.user_memory_embeddings(memory_id, user_id);
