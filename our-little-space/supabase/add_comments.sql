-- Casa's World: balasan anonim di wish
-- Jalankan sekali di Supabase > SQL Editor > New query > Run
create table if not exists public.wish_comments (
  id uuid primary key default gen_random_uuid(),
  wish_id uuid not null references public.wishes(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 500),
  author text check (author is null or char_length(btrim(author)) between 1 and 40),
  created_at timestamptz not null default now()
);
alter table public.wish_comments add column if not exists author text check (author is null or char_length(btrim(author)) between 1 and 40);
create index if not exists wish_comments_wish_idx on public.wish_comments (wish_id, created_at);
alter table public.wish_comments enable row level security;
drop policy if exists "comments_read" on public.wish_comments;
create policy "comments_read" on public.wish_comments for select using (true);
drop policy if exists "comments_insert" on public.wish_comments;
create policy "comments_insert" on public.wish_comments for insert to anon, authenticated with check (char_length(btrim(body)) between 1 and 500);
drop policy if exists "comments_admin_delete" on public.wish_comments;
create policy "comments_admin_delete" on public.wish_comments for delete to authenticated using (public.is_admin());
grant select, insert on public.wish_comments to anon, authenticated;
grant delete on public.wish_comments to authenticated;
do $$ begin
  begin alter publication supabase_realtime add table public.wish_comments; exception when others then null; end;
end $$;
