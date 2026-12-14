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
