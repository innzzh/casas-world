-- Menaikkan batas panjang pesan. Jalankan sekali di SQL Editor (aman dijalankan ulang).
-- Wish: 3000 karakter · Kapsul waktu: 5000 karakter · Saran: 3000 karakter

-- Wish
alter table public.wishes drop constraint if exists wishes_body_check;
alter table public.wishes add constraint wishes_body_check check (char_length(body) between 1 and 5000);
drop policy if exists "public submit anonymous wishes" on public.wishes;
create policy "public submit anonymous wishes" on public.wishes for insert to anon, authenticated
  with check (char_length(body) between 1 and 3000);

-- Kapsul waktu
alter table public.capsules drop constraint if exists capsules_body_check;
alter table public.capsules add constraint capsules_body_check check (char_length(body) between 1 and 5000);
drop policy if exists "public seal capsule" on public.capsules;
create policy "public seal capsule" on public.capsules for insert to anon, authenticated
  with check (char_length(body) between 1 and 5000 and open_at = public.next_anniversary());

-- Kotak saran
alter table public.suggestions drop constraint if exists suggestions_body_check;
alter table public.suggestions add constraint suggestions_body_check check (char_length(body) between 1 and 3000);
drop policy if exists "public send suggestion" on public.suggestions;
create policy "public send suggestion" on public.suggestions for insert to anon, authenticated
  with check (char_length(body) between 1 and 3000);
