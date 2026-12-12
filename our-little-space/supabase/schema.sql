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
