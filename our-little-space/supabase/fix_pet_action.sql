-- Perbaikan: kolom "fish" ambigu di pet_action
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
