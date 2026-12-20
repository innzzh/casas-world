-- Our Little Space: SEMUA update database jadi satu. Aman dijalankan ulang.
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


-- ===================== add_pet3.sql =====================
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
  update public.pet_daily pd set
    total = pd.total + 1,
    fish = pd.fish + case when a = 'feed' then f else 0 end,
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


-- ===================== add_wardrobe.sql =====================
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



-- ===================== add_visits.sql =====================
-- Statistik pengunjung untuk halaman admin.
-- Aman dijalankan ulang. Tidak menyimpan IP, nama, atau data pribadi:
-- tiap browser cuma diberi kode acak.
create table if not exists public.visits (
  id bigint generated always as identity primary key,
  day date not null default ((now() at time zone 'Asia/Makassar')::date),
  visitor text not null check (char_length(visitor) between 8 and 40),
  page text not null check (char_length(page) between 1 and 30),
  created_at timestamptz not null default now()
);
create unique index if not exists visits_once_idx on public.visits (day, visitor, page);
create index if not exists visits_day_idx on public.visits (day);
alter table public.visits enable row level security;
-- sengaja tanpa policy: tabel cuma bisa diisi/dibaca lewat fungsi di bawah

create or replace function public.track_visit(v text, p text)
returns void language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'Asia/Makassar')::date;
begin
  if v is null or v !~ '^[A-Za-z0-9_-]{8,40}$' then return; end if;
  if p is null or p !~ '^[a-z0-9_-]{1,30}$' then return; end if;
  insert into public.visits (day, visitor, page) values (d, v, p)
  on conflict (day, visitor, page) do nothing;
  -- bersih-bersih data yang sudah lebih dari setahun
  if random() < 0.01 then delete from public.visits where day < d - 400; end if;
end $$;
grant execute on function public.track_visit(text, text) to anon, authenticated;

create or replace function public.visit_stats()
returns json language plpgsql stable security definer set search_path = public as $$
declare d date := (now() at time zone 'Asia/Makassar')::date; r json;
begin
  if not public.is_admin() then raise exception 'khusus admin'; end if;
  select json_build_object(
    'today', (select count(distinct visitor) from public.visits where day = d),
    'week',  (select count(distinct visitor) from public.visits where day > d - 7),
    'month', (select count(distinct visitor) from public.visits where day > d - 30),
    'all',   (select count(distinct visitor) from public.visits),
    'daily', (select coalesce(json_agg(x order by x.day), '[]'::json) from (
               select g::date as day, (select count(distinct visitor) from public.visits v where v.day = g::date) as n
               from generate_series(d - 13, d, interval '1 day') g) x),
    'pages', (select coalesce(json_agg(y), '[]'::json) from (
               select page, count(*) as n from public.visits where day > d - 30
               group by page order by n desc limit 8) y)
  ) into r;
  return r;
end $$;
revoke execute on function public.visit_stats() from anon;
grant execute on function public.visit_stats() to authenticated;


-- ===== add_galeri_live.sql =====
-- Jalur cadangan Galeri Kenangan buat HP yang koneksi realtime-nya keblokir.
-- Aman dijalankan ulang.
create table if not exists public.galeri_live(
  id text primary key,
  rt boolean not null default true,
  info jsonb not null default '{}',
  ev jsonb, ev_at bigint not null default 0,
  chat text, chat_at bigint not null default 0,
  seen timestamptz not null default now()
);
alter table public.galeri_live enable row level security;
revoke all on public.galeri_live from anon, authenticated;

create or replace function public.galeri_ping(p_id text, p_rt boolean, p_info jsonb, p_ev jsonb default null, p_chat text default null, p_leave boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare now_ms bigint := (extract(epoch from clock_timestamp())*1000)::bigint; res jsonb;
begin
  if p_id is null or length(p_id) > 20 then return jsonb_build_object('now', now_ms, 'list', '[]'::jsonb); end if;
  if p_leave then delete from galeri_live where id = p_id; return jsonb_build_object('now', now_ms, 'list', '[]'::jsonb); end if;
  if p_info is null or pg_column_size(p_info) > 600 then p_info := '{}'; end if;
  insert into galeri_live(id, rt, info, seen) values (p_id, coalesce(p_rt, true), p_info, now())
    on conflict (id) do update set rt = excluded.rt, info = excluded.info, seen = now();
  if p_ev is not null and pg_column_size(p_ev) < 300 then
    update galeri_live set ev = p_ev, ev_at = now_ms where id = p_id;
  end if;
  if p_chat is not null and length(p_chat) between 1 and 140 then
    update galeri_live set chat = p_chat, chat_at = now_ms where id = p_id and now_ms - chat_at > 1500;
  end if;
  delete from galeri_live where seen < now() - interval '30 seconds';
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'rt', rt, 'info', info, 'ev', ev, 'ev_at', ev_at, 'chat', chat, 'chat_at', chat_at)), '[]'::jsonb)
    into res from galeri_live where id <> p_id and seen > now() - interval '15 seconds';
  return jsonb_build_object('now', now_ms, 'list', res);
end $$;
grant execute on function public.galeri_ping(text, boolean, jsonb, jsonb, text, boolean) to anon, authenticated;


-- ===== add_galeri_admin.sql =====
-- Galeri Kenangan: tanda admin yang terverifikasi + admin bisa mindahin pengunjung.
-- Butuh add_galeri_live.sql udah dijalankan duluan. Aman dijalankan ulang.
alter table public.galeri_live add column if not exists adm boolean not null default false;
alter table public.galeri_live add column if not exists cmd jsonb;
alter table public.galeri_live add column if not exists cmd_at bigint not null default 0;

create or replace function public.galeri_ping(p_id text, p_rt boolean, p_info jsonb, p_ev jsonb default null, p_chat text default null, p_leave boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare now_ms bigint := (extract(epoch from clock_timestamp())*1000)::bigint; res jsonb; am boolean := coalesce(public.is_admin(), false); my record;
begin
  if p_id is null or length(p_id) > 20 then return jsonb_build_object('now', now_ms, 'list', '[]'::jsonb); end if;
  if p_leave then delete from galeri_live where id = p_id; return jsonb_build_object('now', now_ms, 'list', '[]'::jsonb); end if;
  if p_info is null or pg_column_size(p_info) > 600 then p_info := '{}'; end if;
  insert into galeri_live(id, rt, info, adm, seen) values (p_id, coalesce(p_rt, true), p_info, am, now())
    on conflict (id) do update set rt = excluded.rt, info = excluded.info, adm = excluded.adm, seen = now();
  if p_ev is not null and pg_column_size(p_ev) < 300 then
    update galeri_live set ev = p_ev, ev_at = now_ms where id = p_id;
  end if;
  if p_chat is not null and length(p_chat) between 1 and 140 then
    update galeri_live set chat = p_chat, chat_at = now_ms where id = p_id and now_ms - chat_at > 1500;
  end if;
  delete from galeri_live where seen < now() - interval '30 seconds';
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'rt', rt, 'adm', adm, 'info', info, 'ev', ev, 'ev_at', ev_at, 'chat', chat, 'chat_at', chat_at)), '[]'::jsonb)
    into res from galeri_live where id <> p_id and seen > now() - interval '15 seconds';
  select cmd, cmd_at into my from galeri_live where id = p_id;
  return jsonb_build_object('now', now_ms, 'list', res, 'me_adm', am, 'cmd', my.cmd, 'cmd_at', my.cmd_at);
end $$;
grant execute on function public.galeri_ping(text, boolean, jsonb, jsonb, text, boolean) to anon, authenticated;

-- cuma admin: kirim perintah ke satu pengunjung (p_target = id) atau semua (p_target = '*')
create or replace function public.galeri_admin_cmd(p_target text, p_cmd jsonb, p_from text default null)
returns integer language plpgsql security definer set search_path = public as $$
declare now_ms bigint := (extract(epoch from clock_timestamp())*1000)::bigint; n integer;
begin
  if not coalesce(public.is_admin(), false) then raise exception 'khusus admin'; end if;
  if p_cmd is null or pg_column_size(p_cmd) > 300 then raise exception 'perintah nggak valid'; end if;
  update galeri_live set cmd = p_cmd, cmd_at = now_ms
    where (p_target = '*' and id is distinct from p_from) or id = p_target;
  get diagnostics n = row_count; return n;
end $$;
revoke all on function public.galeri_admin_cmd(text, jsonb, text) from public, anon;
grant execute on function public.galeri_admin_cmd(text, jsonb, text) to authenticated;

-- Papan Pesan di Ruang Penghargaan (Galeri Kenangan).
-- Siapa aja bisa baca & nulis pesan pendek, cuma admin yang bisa hapus.
-- Aman dijalankan ulang.
create table if not exists public.galeri_pesan(
  id bigint generated always as identity primary key,
  body text not null check (char_length(body) between 1 and 160),
  author text check (author is null or char_length(author) <= 24),
  color text not null default 'kuning' check (color in ('kuning','pink','biru','hijau','ungu','oranye')),
  created_at timestamptz not null default now()
);
alter table public.galeri_pesan enable row level security;

drop policy if exists "baca pesan galeri" on public.galeri_pesan;
create policy "baca pesan galeri" on public.galeri_pesan for select to anon, authenticated using (true);

drop policy if exists "tulis pesan galeri" on public.galeri_pesan;
create policy "tulis pesan galeri" on public.galeri_pesan for insert to anon, authenticated
  with check (char_length(body) between 1 and 160 and (author is null or char_length(author) <= 24));

drop policy if exists "admin hapus pesan galeri" on public.galeri_pesan;
create policy "admin hapus pesan galeri" on public.galeri_pesan for delete to authenticated using (public.is_admin());

grant select, insert on public.galeri_pesan to anon, authenticated;
grant delete on public.galeri_pesan to authenticated;

-- biar nggak dibanjiri: maksimal 300 pesan baru per jam dari semua orang
create or replace function public.galeri_pesan_batas() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from galeri_pesan where created_at > now() - interval '1 hour') >= 300 then
    raise exception 'papan pesan lagi penuh, coba lagi nanti';
  end if;
  return new;
end $$;
drop trigger if exists galeri_pesan_batas on public.galeri_pesan;
create trigger galeri_pesan_batas before insert on public.galeri_pesan for each row execute function public.galeri_pesan_batas();

do $$ begin
  alter publication supabase_realtime add table public.galeri_pesan;
exception when others then null; end $$;

-- Ruang Admin di Galeri Kenangan: surat & rekaman yang cuma bisa dibuka admin.
-- Aman dijalankan ulang.

create table if not exists public.admin_surat(
  id bigint generated always as identity primary key,
  judul text not null check (char_length(judul) between 1 and 120),
  isi text not null check (char_length(isi) between 1 and 20000),
  penulis text check (penulis is null or char_length(penulis) <= 40),
  created_at timestamptz not null default now()
);
alter table public.admin_surat enable row level security;
revoke all on public.admin_surat from anon;
drop policy if exists "admin kelola surat" on public.admin_surat;
create policy "admin kelola surat" on public.admin_surat for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.admin_surat to authenticated;

create table if not exists public.admin_rekaman(
  id bigint generated always as identity primary key,
  judul text not null check (char_length(judul) between 1 and 120),
  path text not null,
  ambient boolean not null default false,
  penulis text check (penulis is null or char_length(penulis) <= 40),
  created_at timestamptz not null default now()
);
alter table public.admin_rekaman enable row level security;
revoke all on public.admin_rekaman from anon;
drop policy if exists "admin kelola rekaman" on public.admin_rekaman;
create policy "admin kelola rekaman" on public.admin_rekaman for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.admin_rekaman to authenticated;

-- tempat file rekaman: privat, cuma admin yang bisa baca/upload/hapus (maks 30 MB per file)
insert into storage.buckets (id, name, public, file_size_limit)
values ('admin-rekaman', 'admin-rekaman', false, 31457280)
on conflict (id) do update set public = false, file_size_limit = 31457280;

drop policy if exists "admin baca rekaman" on storage.objects;
create policy "admin baca rekaman" on storage.objects for select to authenticated using (bucket_id = 'admin-rekaman' and public.is_admin());
drop policy if exists "admin upload rekaman" on storage.objects;
create policy "admin upload rekaman" on storage.objects for insert to authenticated with check (bucket_id = 'admin-rekaman' and public.is_admin());
drop policy if exists "admin hapus rekaman" on storage.objects;
create policy "admin hapus rekaman" on storage.objects for delete to authenticated using (bucket_id = 'admin-rekaman' and public.is_admin());

-- Admin bisa narik orang ke Ruang Admin (link lagu sementara ikut dikirim, jadi batas ukuran perintah dinaikkan).
create or replace function public.galeri_admin_cmd(p_target text, p_cmd jsonb, p_from text default null)
returns integer language plpgsql security definer set search_path = public as $$
declare now_ms bigint := (extract(epoch from clock_timestamp())*1000)::bigint; n integer;
begin
  if not coalesce(public.is_admin(), false) then raise exception 'khusus admin'; end if;
  if p_cmd is null or pg_column_size(p_cmd) > 2000 then raise exception 'perintah nggak valid'; end if;
  update galeri_live set cmd = p_cmd, cmd_at = now_ms
    where (p_target = '*' and id is distinct from p_from) or id = p_target;
  get diagnostics n = row_count; return n;
end $$;
revoke all on function public.galeri_admin_cmd(text, jsonb, text) from public, anon;
grant execute on function public.galeri_admin_cmd(text, jsonb, text) to authenticated;

-- Papan juara Menara Obby (Galeri Kenangan). Rekor tercepat per perangkat.
-- Aman dijalankan ulang.
create table if not exists public.obby_rekor(
  dev text primary key check (char_length(dev) between 3 and 40),
  nama text not null check (char_length(nama) between 1 and 24),
  ms integer not null check (ms between 15000 and 3600000),
  updated_at timestamptz not null default now()
);
alter table public.obby_rekor enable row level security;
drop policy if exists "baca rekor obby" on public.obby_rekor;
create policy "baca rekor obby" on public.obby_rekor for select to anon, authenticated using (true);
drop policy if exists "admin hapus rekor obby" on public.obby_rekor;
create policy "admin hapus rekor obby" on public.obby_rekor for delete to authenticated using (public.is_admin());
grant select on public.obby_rekor to anon, authenticated;
grant delete on public.obby_rekor to authenticated;

-- kirim waktu: cuma kesimpen kalau lebih cepat dari rekor sebelumnya
create or replace function public.obby_kirim(p_dev text, p_nama text, p_ms integer)
returns integer language plpgsql security definer set search_path = public as $$
declare v_nama text := left(btrim(coalesce(p_nama, '')), 24);
begin
  if p_dev is null or char_length(p_dev) not between 3 and 40 then raise exception 'perangkat nggak valid'; end if;
  if v_nama = '' then v_nama := 'Tamu'; end if;
  if p_ms is null or p_ms < 15000 or p_ms > 3600000 then raise exception 'waktu nggak valid'; end if;
  insert into obby_rekor(dev, nama, ms) values (p_dev, v_nama, p_ms)
  on conflict (dev) do update set ms = least(obby_rekor.ms, excluded.ms), nama = excluded.nama,
    updated_at = case when excluded.ms < obby_rekor.ms then now() else obby_rekor.updated_at end;
  return (select ms from obby_rekor where dev = p_dev);
end $$;
revoke all on function public.obby_kirim(text, text, integer) from public;
grant execute on function public.obby_kirim(text, text, integer) to anon, authenticated;

-- Buku tamu Galeri Kenangan: catat siapa aja yang main ke galeri tiap hari.
-- Cuma admin yang bisa lihat (dari Ruang Admin). Aman dijalankan ulang.
create table if not exists public.galeri_tamu(
  day date not null default ((now() at time zone 'Asia/Makassar')::date),
  dev text not null check (char_length(dev) between 3 and 40),
  nama text not null check (char_length(nama) between 1 and 24),
  pertama timestamptz not null default now(),
  terakhir timestamptz not null default now(),
  zona text[] not null default '{}',
  primary key (day, dev)
);
alter table public.galeri_tamu enable row level security;
-- sengaja tanpa policy: diisi & dibaca lewat fungsi di bawah

create or replace function public.galeri_tamu_catat(p_dev text, p_nama text, p_zona text default null)
returns void language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'Asia/Makassar')::date; v_nama text := left(btrim(coalesce(p_nama, '')), 24); z text := left(btrim(coalesce(p_zona, '')), 30);
begin
  if p_dev is null or p_dev !~ '^[A-Za-z0-9_-]{3,40}$' then return; end if;
  if v_nama = '' then v_nama := 'Tamu'; end if;
  insert into galeri_tamu(day, dev, nama, zona) values (d, p_dev, v_nama, case when z = '' then '{}'::text[] else array[z] end)
  on conflict (day, dev) do update set nama = excluded.nama, terakhir = now(),
    zona = case when z = '' or z = any(galeri_tamu.zona) or cardinality(galeri_tamu.zona) >= 20 then galeri_tamu.zona else galeri_tamu.zona || z end;
  if random() < 0.01 then delete from galeri_tamu where day < d - 120; end if;
end $$;
grant execute on function public.galeri_tamu_catat(text, text, text) to anon, authenticated;

create or replace function public.galeri_tamu_lihat(p_day date default null)
returns table(nama text, pertama timestamptz, terakhir timestamptz, zona text[]) language plpgsql stable security definer set search_path = public as $$
begin
  if not coalesce(public.is_admin(), false) then raise exception 'khusus admin'; end if;
  return query select t.nama, t.pertama, t.terakhir, t.zona from galeri_tamu t
    where t.day = coalesce(p_day, (now() at time zone 'Asia/Makassar')::date) order by t.pertama;
end $$;
revoke all on function public.galeri_tamu_lihat(date) from public, anon;
grant execute on function public.galeri_tamu_lihat(date) to authenticated;

-- Papan juara Menara Obby per tahap (1-5). Jalankan setelah add_obby_rekor.sql. Aman dijalankan ulang.
create table if not exists public.obby_rekor(
  dev text not null check (char_length(dev) between 3 and 40),
  nama text not null check (char_length(nama) between 1 and 24),
  ms integer not null check (ms between 15000 and 3600000),
  updated_at timestamptz not null default now()
);
alter table public.obby_rekor add column if not exists tahap smallint not null default 1;
do $$ begin
  alter table public.obby_rekor drop constraint if exists obby_rekor_pkey;
  alter table public.obby_rekor add constraint obby_rekor_pkey primary key (dev, tahap);
exception when others then null; end $$;
alter table public.obby_rekor drop constraint if exists obby_rekor_tahap_check;
alter table public.obby_rekor add constraint obby_rekor_tahap_check check (tahap between 1 and 5);
alter table public.obby_rekor enable row level security;
drop policy if exists "baca rekor obby" on public.obby_rekor;
create policy "baca rekor obby" on public.obby_rekor for select to anon, authenticated using (true);
drop policy if exists "admin hapus rekor obby" on public.obby_rekor;
create policy "admin hapus rekor obby" on public.obby_rekor for delete to authenticated using (public.is_admin());
grant select on public.obby_rekor to anon, authenticated;
grant delete on public.obby_rekor to authenticated;

drop function if exists public.obby_kirim(text, text, integer);
create or replace function public.obby_kirim(p_dev text, p_nama text, p_ms integer, p_tahap integer default 1)
returns integer language plpgsql security definer set search_path = public as $$
declare v_nama text := left(btrim(coalesce(p_nama, '')), 24); v_t smallint := coalesce(p_tahap, 1);
begin
  if p_dev is null or char_length(p_dev) not between 3 and 40 then raise exception 'perangkat nggak valid'; end if;
  if v_t < 1 or v_t > 5 then raise exception 'tahap nggak valid'; end if;
  if v_nama = '' then v_nama := 'Tamu'; end if;
  if p_ms is null or p_ms < 15000 or p_ms > 3600000 then raise exception 'waktu nggak valid'; end if;
  insert into obby_rekor(dev, nama, ms, tahap) values (p_dev, v_nama, p_ms, v_t)
  on conflict (dev, tahap) do update set ms = least(obby_rekor.ms, excluded.ms), nama = excluded.nama,
    updated_at = case when excluded.ms < obby_rekor.ms then now() else obby_rekor.updated_at end;
  return (select ms from obby_rekor where dev = p_dev and tahap = v_t);
end $$;
revoke all on function public.obby_kirim(text, text, integer, integer) from public;
grant execute on function public.obby_kirim(text, text, integer, integer) to anon, authenticated;
