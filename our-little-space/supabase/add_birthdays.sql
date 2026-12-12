-- Casa's World: ulang tahun anak Casa (tanpa tahun lahir)
-- Jalankan sekali di Supabase > SQL Editor > New query > Run
create table if not exists public.birthdays (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 40),
  day int not null check (day between 1 and 31),
  month int not null check (month between 1 and 12),
  created_at timestamptz not null default now()
);
alter table public.birthdays enable row level security;
drop policy if exists "birthdays_read" on public.birthdays;
create policy "birthdays_read" on public.birthdays for select using (true);
drop policy if exists "birthdays_admin" on public.birthdays;
create policy "birthdays_admin" on public.birthdays for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select on public.birthdays to anon, authenticated;
grant insert, update, delete on public.birthdays to authenticated;
do $$ begin
  begin alter publication supabase_realtime add table public.birthdays; exception when others then null; end;
end $$;

-- Hitungan "dirayain" per orang per tahun
create table if not exists public.birthday_cheers (
  birthday_id uuid not null references public.birthdays(id) on delete cascade,
  year int not null,
  total bigint not null default 0,
  primary key (birthday_id, year)
);
alter table public.birthday_cheers enable row level security;
drop policy if exists "cheers_read" on public.birthday_cheers;
create policy "cheers_read" on public.birthday_cheers for select using (true);
grant select on public.birthday_cheers to anon, authenticated;
create or replace function public.cheer_birthday(target uuid, n int default 1)
returns bigint language plpgsql security definer set search_path = public as $$
declare y int := extract(year from (now() at time zone 'Asia/Makassar'))::int; t bigint;
begin
  insert into public.birthday_cheers (birthday_id, year, total) values (target, y, least(greatest(n,1),20))
  on conflict (birthday_id, year) do update set total = public.birthday_cheers.total + least(greatest(n,1),20)
  returning total into t;
  return t;
end $$;
grant execute on function public.cheer_birthday(uuid, int) to anon, authenticated;
do $$ begin
  begin alter publication supabase_realtime add table public.birthday_cheers; exception when others then null; end;
end $$;

-- Kiriman ultah dari anggota (dicek admin dulu sebelum tampil)
create table if not exists public.birthday_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 40),
  day int not null check (day between 1 and 31),
  month int not null check (month between 1 and 12),
  created_at timestamptz not null default now()
);
alter table public.birthday_requests enable row level security;
drop policy if exists "bday_req_insert" on public.birthday_requests;
create policy "bday_req_insert" on public.birthday_requests for insert to anon, authenticated with check (char_length(btrim(name)) between 1 and 40);
drop policy if exists "bday_req_admin" on public.birthday_requests;
create policy "bday_req_admin" on public.birthday_requests for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant insert on public.birthday_requests to anon, authenticated;
grant select, delete on public.birthday_requests to authenticated;

-- Titip pesan ulang tahun (baru kebuka pas hari H)
create table if not exists public.birthday_notes (
  id uuid primary key default gen_random_uuid(),
  birthday_id uuid not null references public.birthdays(id) on delete cascade,
  year int not null,
  body text not null check (char_length(btrim(body)) between 1 and 400),
  author text check (author is null or char_length(btrim(author)) between 1 and 40),
  created_at timestamptz not null default now()
);
create index if not exists birthday_notes_idx on public.birthday_notes (birthday_id, year);
alter table public.birthday_notes enable row level security;
drop policy if exists "bday_notes_insert" on public.birthday_notes;
create policy "bday_notes_insert" on public.birthday_notes for insert to anon, authenticated
  with check (char_length(btrim(body)) between 1 and 400 and year between extract(year from now())::int and extract(year from now())::int + 1);
drop policy if exists "bday_notes_read_on_day" on public.birthday_notes;
create policy "bday_notes_read_on_day" on public.birthday_notes for select using (
  public.is_admin() or exists (
    select 1 from public.birthdays b
    where b.id = birthday_id
      and year = extract(year from (now() at time zone 'Asia/Makassar'))::int
      and b.month = extract(month from (now() at time zone 'Asia/Makassar'))::int
      and b.day = extract(day from (now() at time zone 'Asia/Makassar'))::int
  )
);
drop policy if exists "bday_notes_admin_delete" on public.birthday_notes;
create policy "bday_notes_admin_delete" on public.birthday_notes for delete to authenticated using (public.is_admin());
grant insert, select on public.birthday_notes to anon, authenticated;
grant delete on public.birthday_notes to authenticated;
-- jumlah pesan yang nunggu dibuka (isinya tetap rahasia)
create or replace function public.birthday_note_counts()
returns table (birthday_id uuid, year int, total bigint) language sql security definer set search_path = public as $$
  select birthday_id, year, count(*) from public.birthday_notes group by birthday_id, year;
$$;
grant execute on function public.birthday_note_counts() to anon, authenticated;
do $$ begin
  begin alter publication supabase_realtime add table public.birthday_notes; exception when others then null; end;
end $$;
