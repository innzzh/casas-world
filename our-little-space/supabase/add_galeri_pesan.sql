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
