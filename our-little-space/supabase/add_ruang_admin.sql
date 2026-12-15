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
