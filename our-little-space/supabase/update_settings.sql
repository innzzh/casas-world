-- Jalankan sekali kalau add_spotify.sql belum dijalankan. Aman dijalankan ulang.
-- Pengaturan website (dipakai untuk link playlist Spotify).
-- Semua orang bisa membaca, hanya admin yang bisa mengubah. Aman dijalankan ulang.
create table if not exists public.site_settings (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
drop policy if exists "public read settings" on public.site_settings;
create policy "public read settings" on public.site_settings for select to anon, authenticated using (true);
drop policy if exists "admins manage settings" on public.site_settings;
create policy "admins manage settings" on public.site_settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select on public.site_settings to anon;
grant select, insert, update, delete on public.site_settings to authenticated;
