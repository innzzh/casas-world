-- Casa's World: Mood hari ini + Peluk bareng
-- Jalankan sekali di Supabase > SQL Editor > New query > Run

create table if not exists public.moods (
  id bigint generated always as identity primary key,
  mood text not null check (mood in ('happy','sleepy','sad','fire','hungry')),
  created_at timestamptz not null default now()
);
alter table public.moods enable row level security;
drop policy if exists "moods_read" on public.moods;
create policy "moods_read" on public.moods for select using (true);
drop policy if exists "moods_insert" on public.moods;
create policy "moods_insert" on public.moods for insert with check (true);
grant select, insert on public.moods to anon, authenticated;

create table if not exists public.hugs (
  id int primary key default 1 check (id = 1),
  total bigint not null default 0
);
insert into public.hugs (id, total) values (1, 0) on conflict (id) do nothing;
alter table public.hugs enable row level security;
drop policy if exists "hugs_read" on public.hugs;
create policy "hugs_read" on public.hugs for select using (true);
grant select on public.hugs to anon, authenticated;

create or replace function public.add_hugs(n int default 1)
returns bigint language sql security definer set search_path = public as $$
  update public.hugs set total = total + least(greatest(n, 1), 20) where id = 1 returning total;
$$;
grant execute on function public.add_hugs(int) to anon, authenticated;

do $$ begin
  begin alter publication supabase_realtime add table public.moods; exception when others then null; end;
  begin alter publication supabase_realtime add table public.hugs; exception when others then null; end;
end $$;
