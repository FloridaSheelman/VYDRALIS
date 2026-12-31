
create table if not exists public.visual_memory_assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  storage_path text not null unique,
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp')),
  byte_size bigint not null check (byte_size between 1 and 10485760),
  sha256 text not null check (sha256 ~ '^[a-f0-9]{64}$'),
  description text not null default '' check (char_length(description) <= 1000),
  created_at timestamptz not null default now(),
  constraint visual_memory_assets_owner_path_check
    check (storage_path like user_id::text || '/%')
);
create index if not exists visual_memory_assets_user_created_idx
  on public.visual_memory_assets(user_id, created_at desc);
alter table public.visual_memory_assets enable row level security;
drop policy if exists visual_memory_assets_select_own on public.visual_memory_assets;
create policy visual_memory_assets_select_own on public.visual_memory_assets for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists visual_memory_assets_insert_own on public.visual_memory_assets;
create policy visual_memory_assets_insert_own on public.visual_memory_assets for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists visual_memory_assets_delete_own on public.visual_memory_assets;
create policy visual_memory_assets_delete_own on public.visual_memory_assets for delete to authenticated
  using ((select auth.uid()) = user_id);
revoke all on public.visual_memory_assets from public, anon;
grant select, insert, delete on public.visual_memory_assets to authenticated;
grant all on public.visual_memory_assets to service_role;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vydralis-visual-memory', 'vydralis-visual-memory', false, 10485760,
  array['image/jpeg', 'image/png', 'image/webp']::text[])
on conflict (id) do update set public = false, file_size_limit = 10485760,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']::text[];
drop policy if exists vydralis_visual_memory_insert_own on storage.objects;
create policy vydralis_visual_memory_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'vydralis-visual-memory' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists vydralis_visual_memory_select_own on storage.objects;
create policy vydralis_visual_memory_select_own on storage.objects for select to authenticated
  using (bucket_id = 'vydralis-visual-memory' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists vydralis_visual_memory_delete_own on storage.objects;
create policy vydralis_visual_memory_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'vydralis-visual-memory' and (storage.foldername(name))[1] = (select auth.uid())::text);
