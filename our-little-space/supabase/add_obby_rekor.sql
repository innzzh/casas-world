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
