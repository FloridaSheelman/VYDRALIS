create unique index if not exists user_memories_user_memory_key_ci_uidx
  on public.user_memories(user_id, lower(memory_key));

create unique index if not exists user_memory_suggestions_pending_key_uidx
  on public.user_memory_suggestions(user_id, memory_key)
  where status = 'pending';

create unique index if not exists user_memory_suggestions_pending_key_ci_uidx
  on public.user_memory_suggestions(user_id, lower(memory_key))
  where status = 'pending';
