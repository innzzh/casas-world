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

-- 2) Kode hadiah stiker (sekali pakai)
create table if not exists public.sticker_gifts (
  code text primary key,
  sticker_id text not null check (char_length(sticker_id) <= 60),
  created_at timestamptz not null default now(),
  claimed_at timestamptz
);
alter table public.sticker_gifts enable row level security;
-- sengaja tanpa policy select: kode cuma bisa dibuat/diklaim lewat fungsi di bawah

create or replace function public.create_gift(s text)
returns text language plpgsql security definer set search_path = public as $$
declare c text;
begin
  loop
    c := 'CASA-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
    begin
      insert into public.sticker_gifts (code, sticker_id) values (c, left(s, 60));
      return c;
    exception when unique_violation then
      -- coba kode lain
    end;
  end loop;
end $$;
grant execute on function public.create_gift(text) to anon, authenticated;

create or replace function public.claim_gift(c text)
returns text language sql security definer set search_path = public as $$
  update public.sticker_gifts set claimed_at = now()
  where code = upper(btrim(c)) and claimed_at is null
  returning sticker_id;
$$;
grant execute on function public.claim_gift(text) to anon, authenticated;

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
