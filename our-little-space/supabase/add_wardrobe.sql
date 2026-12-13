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
