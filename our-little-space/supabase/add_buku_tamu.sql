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
