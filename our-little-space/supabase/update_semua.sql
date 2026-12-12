-- Casa's World: SEMUA update database jadi satu. Aman dijalankan ulang.
-- JANGAN jalankan seed_wishes_1000jam.sql atau schema.sql.

-- ===================== add_fun.sql =====================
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


-- ===================== add_comments.sql =====================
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


-- ===================== update_memories.sql =====================
-- Casa's World: Memory Lane bisa banyak foto + tanggal kejadian
-- Jalankan sekali di Supabase > SQL Editor > New query > Run
alter table public.memories add column if not exists photos text[] not null default '{}';
alter table public.memories add column if not exists taken_at date;
update public.memories set photos = array[image_url] where coalesce(array_length(photos,1),0) = 0 and image_url is not null;
update public.memories set taken_at = (created_at at time zone 'Asia/Makassar')::date where taken_at is null;


-- ===================== add_birthdays.sql =====================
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


-- ===================== seed_birthdays.sql =====================
-- Casa's World: isi awal ulang tahun warga Casa
-- Jalankan SETELAH add_birthdays.sql. Aman dijalankan ulang (nama yang sudah ada dilewati).
insert into public.birthdays (name, day, month)
select v.name, v.day, v.month
from (values
  ('Kak Keju', 8, 9),
  ('Ka Bek', 10, 6),
  ('Jet', 23, 1),
  ('Mima', 5, 10),
  ('Fa', 9, 5),
  ('Adel', 30, 8),
  ('ZR', 15, 5),
  ('Yaps', 4, 2),
  ('Dip', 5, 3),
  ('Anan', 7, 12),
  ('Al', 6, 5),
  ('Wilo', 9, 1),
  ('Sonya', 23, 11),
  ('Marlo', 1, 9),
  ('Bil', 24, 12),
  ('Pip', 5, 12)
) as v(name, day, month)
where not exists (select 1 from public.birthdays b where lower(b.name) = lower(v.name));


-- ===================== add_fun2.sql =====================
-- Casa's World: stiker (reaksi + tukar kode), pinguin peliharaan, langit bintang
-- Jalankan sekali di Supabase > SQL Editor > New query > Run. Aman dijalankan ulang.

-- 1) Stiker yang ditempel di wish / foto
create table if not exists public.sticker_reacts (
  target text not null check (char_length(target) <= 120),
  sticker_id text not null check (char_length(sticker_id) <= 60),
  total bigint not null default 0,
  primary key (target, sticker_id)
);
alter table public.sticker_reacts enable row level security;
drop policy if exists "sticker_reacts_read" on public.sticker_reacts;
create policy "sticker_reacts_read" on public.sticker_reacts for select using (true);
drop policy if exists "sticker_reacts_admin" on public.sticker_reacts;
create policy "sticker_reacts_admin" on public.sticker_reacts for delete to authenticated using (public.is_admin());
grant select on public.sticker_reacts to anon, authenticated;
grant delete on public.sticker_reacts to authenticated;

create or replace function public.add_sticker(t text, s text)
returns bigint language sql security definer set search_path = public as $$
  insert into public.sticker_reacts (target, sticker_id, total)
  values (left(t, 120), left(s, 60), 1)
  on conflict (target, sticker_id) do update set total = public.sticker_reacts.total + 1
  returning total;
$$;
grant execute on function public.add_sticker(text, text) to anon, authenticated;

-- 2) (dihapus) kode hadiah stiker — dibersihkan kalau dulu sempat dibuat
drop function if exists public.create_gift(text);
drop function if exists public.claim_gift(text);
drop table if exists public.sticker_gifts;

-- 3) Pinguin peliharaan bareng
create table if not exists public.casa_pet (
  id int primary key default 1 check (id = 1),
  food real not null default 70,
  joy real not null default 70,
  xp int not null default 0,
  updated_at timestamptz not null default now()
);
insert into public.casa_pet (id) values (1) on conflict (id) do nothing;
alter table public.casa_pet enable row level security;
drop policy if exists "casa_pet_read" on public.casa_pet;
create policy "casa_pet_read" on public.casa_pet for select using (true);
grant select on public.casa_pet to anon, authenticated;

alter table public.casa_pet add column if not exists clean real not null default 70;
alter table public.casa_pet add column if not exists last_action text;
alter table public.casa_pet add column if not exists last_at timestamptz;
drop function if exists public.pet_action(text);
create or replace function public.pet_action(a text, bonus boolean default false)
returns public.casa_pet language plpgsql security definer set search_path = public as $$
declare p public.casa_pet; h real;
begin
  select * into p from public.casa_pet where id = 1 for update;
  h := greatest(0, extract(epoch from (now() - p.updated_at)) / 3600.0);
  p.food := greatest(0, p.food - h * 3);
  p.joy := greatest(0, p.joy - h * 2.5);
  p.clean := greatest(0, p.clean - h * 2);
  if a = 'feed' then p.food := least(100, p.food + 12);
  elsif a = 'pet' then p.joy := least(100, p.joy + 8);
  elsif a = 'play' then p.joy := least(100, p.joy + 14); p.food := greatest(0, p.food - 4); p.clean := greatest(0, p.clean - 6);
  elsif a = 'bath' then p.clean := least(100, p.clean + 25); p.joy := greatest(0, p.joy - 2);
  elsif a = 'dance' then p.joy := least(100, p.joy + 18);
  elsif a = 'sleep' then p.joy := least(100, p.joy + 5);
  else raise exception 'aksi tidak dikenal';
  end if;
  p.xp := p.xp + case when bonus then 3 else 1 end;
  p.updated_at := now(); p.last_action := a; p.last_at := now();
  update public.casa_pet set food = p.food, joy = p.joy, clean = p.clean, xp = p.xp, updated_at = p.updated_at, last_action = p.last_action, last_at = p.last_at where id = 1;
  return p;
end $$;
grant execute on function public.pet_action(text, boolean) to anon, authenticated;

-- 4) Langit bintang
create table if not exists public.stars (
  id uuid primary key default gen_random_uuid(),
  body text not null check (char_length(btrim(body)) between 1 and 140),
  author text check (author is null or char_length(btrim(author)) between 1 and 40),
  x real not null check (x between 0 and 1),
  y real not null check (y between 0 and 1),
  created_at timestamptz not null default now()
);
alter table public.stars enable row level security;
drop policy if exists "stars_read" on public.stars;
create policy "stars_read" on public.stars for select using (true);
drop policy if exists "stars_insert" on public.stars;
create policy "stars_insert" on public.stars for insert to anon, authenticated with check (char_length(btrim(body)) between 1 and 140);
drop policy if exists "stars_admin_delete" on public.stars;
create policy "stars_admin_delete" on public.stars for delete to authenticated using (public.is_admin());
grant select, insert on public.stars to anon, authenticated;
grant delete on public.stars to authenticated;

do $$ begin
  begin alter publication supabase_realtime add table public.sticker_reacts; exception when others then null; end;
  begin alter publication supabase_realtime add table public.casa_pet; exception when others then null; end;
  begin alter publication supabase_realtime add table public.stars; exception when others then null; end;
end $$;

