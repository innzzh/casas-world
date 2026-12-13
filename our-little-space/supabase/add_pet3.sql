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
