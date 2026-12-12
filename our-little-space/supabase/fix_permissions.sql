-- Perbaikan izin akses untuk project Supabase baru.
-- Project baru kadang tidak otomatis membuka tabel untuk website (Data API),
-- sehingga baca/kirim wish gagal. Keamanan tetap dijaga oleh RLS (policy) di schema.sql.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
grant execute on all functions in schema public to anon, authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated;
