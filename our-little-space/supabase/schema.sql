-- OUR LITTLE SPACE / CASA'S WORLD
-- Jalankan seluruh file ini di Supabase > SQL Editor.
-- Tanggal resmi server: 14 Februari 2026.

create extension if not exists pgcrypto;

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  body text not null check (char_length(body) between 1 and 5000),
  approved boolean not null default true,
  likes integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  image_url text not null,
  category text default 'Umum',
  photos text[] not null default '{}',
  taken_at date,
  created_at timestamptz not null default now()
);

create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  video_url text not null,
  category text default 'Umum',
  created_at timestamptz not null default now()
);

-- Sumber video: 'file' (upload ke Storage), 'youtube', atau 'x' (link postingan X/Twitter).
-- Aman dijalankan ulang pada database yang sudah ada.
alter table public.videos add column if not exists source text not null default 'file';
alter table public.videos drop constraint if exists videos_source_check;
alter table public.videos add constraint videos_source_check check (source in ('file','youtube','x'));

create table if not exists public.timeline (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  event_date date not null,
  kind text default 'milestone',
  created_at timestamptz not null default now()
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  event_date date not null,
  schedule text,
  created_at timestamptz not null default now()
);

create table if not exists public.guestbook (
  id uuid primary key default gen_random_uuid(),
  message text not null check (char_length(message) between 1 and 400),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;
alter table public.wishes enable row level security;
alter table public.memories enable row level security;
alter table public.videos enable row level security;
alter table public.timeline enable row level security;
alter table public.events enable row level security;
alter table public.guestbook enable row level security;

-- Admin list is private; the is_admin() function is used for policies.
drop policy if exists "admins read own row" on public.admins;
create policy "admins read own row" on public.admins for select to authenticated using (user_id = auth.uid());

drop policy if exists "public read approved wishes" on public.wishes;
create policy "public read approved wishes" on public.wishes for select to anon, authenticated using (approved = true);
drop policy if exists "public submit anonymous wishes" on public.wishes;
create policy "public submit anonymous wishes" on public.wishes for insert to anon, authenticated with check (char_length(body) between 1 and 3000);
drop policy if exists "admins manage wishes" on public.wishes;
create policy "admins manage wishes" on public.wishes for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read memories" on public.memories;
create policy "public read memories" on public.memories for select to anon, authenticated using (true);
drop policy if exists "admins manage memories" on public.memories;
create policy "admins manage memories" on public.memories for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read videos" on public.videos;
create policy "public read videos" on public.videos for select to anon, authenticated using (true);
drop policy if exists "admins manage videos" on public.videos;
create policy "admins manage videos" on public.videos for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read timeline" on public.timeline;
create policy "public read timeline" on public.timeline for select to anon, authenticated using (true);
drop policy if exists "admins manage timeline" on public.timeline;
create policy "admins manage timeline" on public.timeline for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read events" on public.events;
create policy "public read events" on public.events for select to anon, authenticated using (true);
drop policy if exists "admins manage events" on public.events;
create policy "admins manage events" on public.events for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read approved guestbook" on public.guestbook;
create policy "public read approved guestbook" on public.guestbook for select to anon, authenticated using (approved = true);
drop policy if exists "public submit guestbook" on public.guestbook;
create policy "public submit guestbook" on public.guestbook for insert to anon, authenticated with check (char_length(message) between 1 and 400);
drop policy if exists "admins manage guestbook" on public.guestbook;
create policy "admins manage guestbook" on public.guestbook for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Reaksi diproses lewat function agar pengunjung tidak mendapat izin UPDATE langsung.
create or replace function public.react_to_wish(target_wish_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.wishes set likes = likes + 1
  where id = target_wish_id and approved = true;
end;
$$;
grant execute on function public.react_to_wish(uuid) to anon, authenticated;

-- Bucket publik untuk membaca media; hanya admin boleh upload/update/delete.
insert into storage.buckets (id, name, public, file_size_limit)
values ('memories','memories',true,10485760)
on conflict (id) do nothing;
insert into storage.buckets (id, name, public, file_size_limit)
values ('videos','videos',true,52428800)
on conflict (id) do nothing;

drop policy if exists "public view memory media" on storage.objects;
create policy "public view memory media" on storage.objects for select to anon, authenticated using (bucket_id in ('memories','videos'));
drop policy if exists "admins upload media" on storage.objects;
create policy "admins upload media" on storage.objects for insert to authenticated with check (bucket_id in ('memories','videos') and public.is_admin());
drop policy if exists "admins update media" on storage.objects;
create policy "admins update media" on storage.objects for update to authenticated using (bucket_id in ('memories','videos') and public.is_admin()) with check (bucket_id in ('memories','videos') and public.is_admin());
drop policy if exists "admins delete media" on storage.objects;
create policy "admins delete media" on storage.objects for delete to authenticated using (bucket_id in ('memories','videos') and public.is_admin());

-- Realtime: aktifkan publication untuk tabel yang ingin live update.
do $$
begin
  alter publication supabase_realtime add table public.wishes;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.memories;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.videos;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.events;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.timeline;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.guestbook;
exception when duplicate_object then null;
end $$;

-- Setelah membuat akun admin melalui Authentication > Users,
-- masukkan UID akun tersebut:
-- insert into public.admins(user_id) values ('PASTE-AUTH-USER-UUID-HERE');

-- ═══════════ KAPSUL WAKTU ═══════════
-- Pesan anonim yang baru bisa dibaca pada anniversary berikutnya (14 Februari).
-- Sebelum tanggal itu, isinya tidak bisa dibaca siapa pun lewat website (dijaga oleh RLS),
-- yang terlihat hanya jumlah kapsul yang tersegel.
create or replace function public.next_anniversary()
returns date
language sql stable
as $$
  select case
    when make_date(extract(year from (now() at time zone 'Asia/Jakarta'))::int, 2, 14) > (now() at time zone 'Asia/Jakarta')::date
      then make_date(extract(year from (now() at time zone 'Asia/Jakarta'))::int, 2, 14)
    else make_date(extract(year from (now() at time zone 'Asia/Jakarta'))::int + 1, 2, 14)
  end;
$$;

create table if not exists public.capsules (
  id uuid primary key default gen_random_uuid(),
  body text not null check (char_length(body) between 1 and 5000),
  open_at date not null default public.next_anniversary(),
  created_at timestamptz not null default now()
);
alter table public.capsules enable row level security;

drop policy if exists "public seal capsule" on public.capsules;
create policy "public seal capsule" on public.capsules for insert to anon, authenticated
  with check (char_length(body) between 1 and 5000 and open_at = public.next_anniversary());
drop policy if exists "public read opened capsules" on public.capsules;
create policy "public read opened capsules" on public.capsules for select to anon, authenticated
  using (open_at <= (now() at time zone 'Asia/Jakarta')::date);
drop policy if exists "admins manage capsules" on public.capsules;
create policy "admins manage capsules" on public.capsules for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Jumlah kapsul tersegel & terbuka, tanpa membuka isinya.
create or replace function public.capsule_stats()
returns json
language sql stable security definer
set search_path = public
as $$
  select json_build_object(
    'sealed', (select count(*) from public.capsules where open_at > (now() at time zone 'Asia/Jakarta')::date),
    'opened', (select count(*) from public.capsules where open_at <= (now() at time zone 'Asia/Jakarta')::date),
    'next_open', public.next_anniversary()
  );
$$;
grant execute on function public.capsule_stats() to anon, authenticated;

-- ═══════════ KOTAK SARAN ═══════════
-- Saran anonim untuk pengembangan website. Siapa pun bisa mengirim, hanya admin yang bisa membaca.
create table if not exists public.suggestions (
  id uuid primary key default gen_random_uuid(),
  body text not null check (char_length(body) between 1 and 3000),
  category text not null default 'lainnya' check (category in ('fitur','tampilan','bug','lainnya')),
  created_at timestamptz not null default now()
);
alter table public.suggestions enable row level security;
drop policy if exists "public send suggestion" on public.suggestions;
create policy "public send suggestion" on public.suggestions for insert to anon, authenticated
  with check (char_length(body) between 1 and 3000);
drop policy if exists "admins manage suggestions" on public.suggestions;
create policy "admins manage suggestions" on public.suggestions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ═══════════ IZIN AKSES DATA API ═══════════
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
grant execute on all functions in schema public to anon, authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated;

-- ═══════════ PENGATURAN WEBSITE (SPOTIFY) ═══════════
create table if not exists public.site_settings (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
drop policy if exists "public read settings" on public.site_settings;
create policy "public read settings" on public.site_settings for select to anon, authenticated using (true);
drop policy if exists "admins manage settings" on public.site_settings;
create policy "admins manage settings" on public.site_settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select on public.site_settings to anon;
grant select, insert, update, delete on public.site_settings to authenticated;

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
create table if not exists public.wish_comments (
  id uuid primary key default gen_random_uuid(),
  wish_id uuid not null references public.wishes(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 500),
  author text check (author is null or char_length(btrim(author)) between 1 and 40),
  created_at timestamptz not null default now()
);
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
  p.xp := p.xp + case when bonus then 2 else 1 end;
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
-- Pinguin imup v3: lemari baju, statistik harian (buku harian & target mingguan),
-- aksi baru (petak umpet, tebak ekspresi, bola salju), ikan dari mini game.
-- Aman dijalankan ulang.

alter table public.casa_pet add column if not exists outfit text;

create table if not exists public.pet_daily (
  day date primary key,
  feed int not null default 0,
  pet int not null default 0,
  play int not null default 0,
  bath int not null default 0,
  dance int not null default 0,
  sleep int not null default 0,
  seek int not null default 0,
  guess int not null default 0,
  snow int not null default 0,
  fish int not null default 0,
  total int not null default 0
);
alter table public.pet_daily enable row level security;
drop policy if exists "pet_daily_read" on public.pet_daily;
create policy "pet_daily_read" on public.pet_daily for select using (true);
grant select on public.pet_daily to anon, authenticated;

-- level dari XP (harus sama dengan web: 0, 60, 180, 400, 750, 1200)
create or replace function public.pet_level(x int) returns int language sql immutable as $$
  select case when x >= 1200 then 6 when x >= 750 then 5 when x >= 400 then 4 when x >= 180 then 3 when x >= 60 then 2 else 1 end
$$;

drop function if exists public.pet_action(text);
drop function if exists public.pet_action(text, boolean);
create or replace function public.pet_action(a text, bonus boolean default false, fish int default 0)
returns public.casa_pet language plpgsql security definer set search_path = public as $$
declare p public.casa_pet; h real; f int; d date;
begin
  f := greatest(0, least(coalesce(fish, 0), 60));
  d := (now() at time zone 'Asia/Makassar')::date;
  select * into p from public.casa_pet where id = 1 for update;
  h := greatest(0, extract(epoch from (now() - p.updated_at)) / 3600.0);
  p.food := greatest(0, p.food - h * 3);
  p.joy := greatest(0, p.joy - h * 2.5);
  p.clean := greatest(0, p.clean - h * 2);
  if a = 'feed' then p.food := least(100, p.food + 12 + least(f, 20) * 0.6); if f = 0 then f := 1; end if;
  elsif a = 'pet' then p.joy := least(100, p.joy + 8);
  elsif a = 'play' then p.joy := least(100, p.joy + 14); p.food := greatest(0, p.food - 4); p.clean := greatest(0, p.clean - 6);
  elsif a = 'bath' then p.clean := least(100, p.clean + 25); p.joy := greatest(0, p.joy - 2);
  elsif a = 'dance' then p.joy := least(100, p.joy + 18);
  elsif a = 'sleep' then p.joy := least(100, p.joy + 5);
  elsif a = 'seek' then p.joy := least(100, p.joy + 10);
  elsif a = 'guess' then p.joy := least(100, p.joy + 6);
  elsif a = 'snow' then p.joy := least(100, p.joy + 10); p.clean := greatest(0, p.clean - 3);
  else raise exception 'aksi tidak dikenal';
  end if;
  p.xp := p.xp + case when bonus then 2 else 1 end;
  p.updated_at := now(); p.last_action := a; p.last_at := now();
  update public.casa_pet set food = p.food, joy = p.joy, clean = p.clean, xp = p.xp, updated_at = p.updated_at, last_action = p.last_action, last_at = p.last_at where id = 1;

  insert into public.pet_daily (day) values (d) on conflict (day) do nothing;
  update public.pet_daily set
    total = total + 1,
    fish = fish + case when a = 'feed' then f else 0 end,
    feed = feed + (a = 'feed')::int, pet = pet + (a = 'pet')::int, play = play + (a = 'play')::int,
    bath = bath + (a = 'bath')::int, dance = dance + (a = 'dance')::int, sleep = sleep + (a = 'sleep')::int,
    seek = seek + (a = 'seek')::int, guess = guess + (a = 'guess')::int, snow = snow + (a = 'snow')::int
  where day = d;
  return p;
end $$;
grant execute on function public.pet_action(text, boolean, int) to anon, authenticated;

-- ganti aksesori (dipakai bareng). Syal kebuka kalau target 300 ikan minggu ini tercapai.
create or replace function public.pet_outfit(o text)
returns public.casa_pet language plpgsql security definer set search_path = public as $$
declare p public.casa_pet; lv int; need int; wk int; d date;
begin
  select * into p from public.casa_pet where id = 1 for update;
  lv := public.pet_level(p.xp);
  if o is null or o = '' then
    o := 'none';
  elsif o = 'syal' then
    d := (now() at time zone 'Asia/Makassar')::date;
    select coalesce(sum(fish), 0) into wk from public.pet_daily where day >= d - ((extract(isodow from d)::int) - 1);
    if wk < 300 then raise exception 'syal belum kebuka minggu ini'; end if;
  else
    need := case o when 'bunga' then 2 when 'pita' then 3 when 'kacamata' then 4 when 'topi' then 5 when 'mahkota' then 6 else null end;
    if need is null then raise exception 'aksesori tidak dikenal'; end if;
    if lv < need then raise exception 'aksesori belum kebuka'; end if;
  end if;
  update public.casa_pet set outfit = o where id = 1;
  p.outfit := o;
  return p;
end $$;
grant execute on function public.pet_outfit(text) to anon, authenticated;

do $$ begin
  begin alter publication supabase_realtime add table public.pet_daily; exception when others then null; end;
end $$;
-- Lemari Baju pinguin: bintang bareng, kotak hadiah, aksesori yang bisa dipakai.
-- Aman dijalankan ulang.

alter table public.casa_pet add column if not exists stars int not null default 0;
alter table public.casa_pet add column if not exists wear jsonb not null default '{}'::jsonb;
alter table public.casa_pet add column if not exists week_bonus date;
alter table public.pet_daily add column if not exists stars int not null default 0;

create table if not exists public.pet_catalog (
  id text primary key,
  slot text not null check (slot in ('hat','glasses','bow','body','special')),
  tier text not null check (tier in ('c','r','e','l'))
);
insert into public.pet_catalog (id, slot, tier) values
  ('hat_baret','hat','c'),
  ('hat_jerami','hat','c'),
  ('hat_beanie','hat','c'),
  ('hat_kucing','hat','r'),
  ('hat_pilot','hat','e'),
  ('hat_wisuda','hat','r'),
  ('hat_pelaut','hat','r'),
  ('hat_mahkota','hat','l'),
  ('hat_sihir','hat','e'),
  ('hat_kelinci','hat','r'),
  ('hat_beruang','hat','r'),
  ('hat_katak','hat','r'),
  ('hat_bucket','hat','c'),
  ('hat_sapi','hat','r'),
  ('hat_dino','hat','e'),
  ('hat_headphone','hat','e'),
  ('hat_cap','hat','c'),
  ('hat_salju','hat','c'),
  ('hat_bando','hat','c'),
  ('hat_krem','hat','c'),
  ('hat_aviator','hat','e'),
  ('hat_tiara','hat','l'),
  ('hat_bunga','hat','r'),
  ('hat_tinggi','hat','l'),
  ('gls_bulat','glasses','c'),
  ('gls_hati','glasses','r'),
  ('gls_pixel','glasses','e'),
  ('gls_biru','glasses','c'),
  ('gls_pilot','glasses','r'),
  ('gls_bintang','glasses','r'),
  ('gls_pink','glasses','c'),
  ('gls_ungu','glasses','c'),
  ('gls_hitam','glasses','c'),
  ('gls_bunga','glasses','r'),
  ('gls_salju','glasses','e'),
  ('gls_pelangi','glasses','l'),
  ('bow_pink','bow','c'),
  ('bow_krem','bow','c'),
  ('bow_bintang','bow','r'),
  ('bow_kotak','bow','c'),
  ('bow_hitam','bow','c'),
  ('bow_sakura','bow','r'),
  ('bow_ungu','bow','c'),
  ('bow_lilac','bow','r'),
  ('bow_putih','bow','c'),
  ('bow_hati','bow','e'),
  ('bow_emas','bow','e'),
  ('bow_gotik','bow','l'),
  ('body_sweater','body','c'),
  ('body_kardigan','body','c'),
  ('body_hoodie','body','r'),
  ('body_jaket','body','r'),
  ('body_pelaut','body','r'),
  ('body_bebek','body','e'),
  ('body_hoodiehitam','body','r'),
  ('body_overall','body','c'),
  ('body_mantel','body','e'),
  ('body_jaslab','body','r'),
  ('body_jas','body','e'),
  ('body_jubah','body','l'),
  ('sp_sayap','special','e'),
  ('sp_kelelawar','special','e'),
  ('sp_halo','special','l'),
  ('sp_tongkat','special','r'),
  ('sp_bulan','special','r'),
  ('sp_tassayap','special','r'),
  ('sp_tasungu','special','c'),
  ('sp_plush','special','l')
on conflict (id) do update set slot = excluded.slot, tier = excluded.tier;

create table if not exists public.pet_items (
  id text primary key references public.pet_catalog(id) on delete cascade,
  got_at timestamptz not null default now()
);
alter table public.pet_catalog enable row level security;
alter table public.pet_items enable row level security;
drop policy if exists "pet_catalog_read" on public.pet_catalog;
create policy "pet_catalog_read" on public.pet_catalog for select using (true);
drop policy if exists "pet_items_read" on public.pet_items;
create policy "pet_items_read" on public.pet_items for select using (true);
grant select on public.pet_catalog, public.pet_items to anon, authenticated;

-- hadiah naik level (gratis, nggak keluar dari kotak)
create or replace function public.pet_freebie_level(i text) returns int language sql immutable as $$
  select case i when 'bow_pink' then 2 when 'hat_baret' then 3 when 'gls_hati' then 4 when 'hat_pilot' then 5 when 'hat_mahkota' then 6 else null end
$$;

-- bintang dari mini game: maks 6 per main, maks 150 sehari untuk semua orang
create or replace function public.pet_stars(n int)
returns public.casa_pet language plpgsql security definer set search_path = public as $$
declare p public.casa_pet; d date; today int; add int;
begin
  d := (now() at time zone 'Asia/Makassar')::date;
  insert into public.pet_daily (day) values (d) on conflict (day) do nothing;
  select stars into today from public.pet_daily where day = d for update;
  add := greatest(0, least(coalesce(n, 0), 6, 150 - today));
  update public.pet_daily set stars = stars + add where day = d;
  update public.casa_pet set stars = stars + add where id = 1 returning * into p;
  return p;
end $$;
grant execute on function public.pet_stars(int) to anon, authenticated;

-- buka kotak hadiah: harga per kelangkaan, isinya acak dari yang belum kebuka
create or replace function public.pet_open_box(t text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare p public.casa_pet; cost int; pick text;
begin
  cost := case t when 'c' then 80 when 'r' then 200 when 'e' then 450 when 'l' then 900 else null end;
  if cost is null then raise exception 'kotak tidak dikenal'; end if;
  select * into p from public.casa_pet where id = 1 for update;
  if p.stars < cost then raise exception 'bintang belum cukup'; end if;
  select c.id into pick from public.pet_catalog c
   where c.tier = t and public.pet_freebie_level(c.id) is null
     and not exists (select 1 from public.pet_items i where i.id = c.id)
   order by random() limit 1;
  if pick is null then raise exception 'semua aksesori di kotak ini sudah kebuka'; end if;
  insert into public.pet_items (id) values (pick);
  update public.casa_pet set stars = stars - cost where id = 1 returning * into p;
  return jsonb_build_object('item', pick, 'stars', p.stars);
end $$;
grant execute on function public.pet_open_box(text) to anon, authenticated;

-- pakai / lepas aksesori (dipakai bareng)
create or replace function public.pet_wear(s text, i text)
returns public.casa_pet language plpgsql security definer set search_path = public as $$
declare p public.casa_pet; cs text; fl int;
begin
  select * into p from public.casa_pet where id = 1 for update;
  if s not in ('hat','glasses','bow','body','special') then raise exception 'slot tidak dikenal'; end if;
  if i is null or i = '' then
    update public.casa_pet set wear = wear - s where id = 1 returning * into p; return p;
  end if;
  select slot into cs from public.pet_catalog where id = i;
  if cs is null or cs <> s then raise exception 'aksesori tidak cocok'; end if;
  fl := public.pet_freebie_level(i);
  if not exists (select 1 from public.pet_items where id = i) and (fl is null or public.pet_level(p.xp) < fl) then
    raise exception 'aksesori belum kebuka';
  end if;
  update public.casa_pet set wear = jsonb_set(wear, array[s], to_jsonb(i)) where id = 1 returning * into p;
  return p;
end $$;
grant execute on function public.pet_wear(text, text) to anon, authenticated;

-- bonus target mingguan: +150 bintang sekali seminggu kalau 300 ikan tercapai
create or replace function public.pet_week_bonus() returns void language plpgsql security definer set search_path = public as $$
declare d date; ws date; wk int; p public.casa_pet;
begin
  d := (now() at time zone 'Asia/Makassar')::date; ws := d - ((extract(isodow from d)::int) - 1);
  select coalesce(sum(fish), 0) into wk from public.pet_daily where day >= ws;
  select * into p from public.casa_pet where id = 1 for update;
  if wk >= 300 and (p.week_bonus is null or p.week_bonus < ws) then
    update public.casa_pet set stars = stars + 150, week_bonus = ws where id = 1;
  end if;
end $$;
grant execute on function public.pet_week_bonus() to anon, authenticated;

do $$ begin
  begin alter publication supabase_realtime add table public.pet_items; exception when others then null; end;
end $$;
