-- Casa's World: Memory Lane bisa banyak foto + tanggal kejadian
-- Jalankan sekali di Supabase > SQL Editor > New query > Run
alter table public.memories add column if not exists photos text[] not null default '{}';
alter table public.memories add column if not exists taken_at date;
update public.memories set photos = array[image_url] where coalesce(array_length(photos,1),0) = 0 and image_url is not null;
update public.memories set taken_at = (created_at at time zone 'Asia/Makassar')::date where taken_at is null;
