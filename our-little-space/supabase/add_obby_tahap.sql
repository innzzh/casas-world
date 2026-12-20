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
