-- Jalur cadangan Galeri Kenangan buat HP yang koneksi realtime-nya keblokir.
-- Aman dijalankan ulang.
create table if not exists public.galeri_live(
  id text primary key,
  rt boolean not null default true,
  info jsonb not null default '{}',
  ev jsonb, ev_at bigint not null default 0,
  chat text, chat_at bigint not null default 0,
  seen timestamptz not null default now()
);
alter table public.galeri_live enable row level security;
revoke all on public.galeri_live from anon, authenticated;

create or replace function public.galeri_ping(p_id text, p_rt boolean, p_info jsonb, p_ev jsonb default null, p_chat text default null, p_leave boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare now_ms bigint := (extract(epoch from clock_timestamp())*1000)::bigint; res jsonb;
begin
  if p_id is null or length(p_id) > 20 then return jsonb_build_object('now', now_ms, 'list', '[]'::jsonb); end if;
  if p_leave then delete from galeri_live where id = p_id; return jsonb_build_object('now', now_ms, 'list', '[]'::jsonb); end if;
  if p_info is null or pg_column_size(p_info) > 600 then p_info := '{}'; end if;
  insert into galeri_live(id, rt, info, seen) values (p_id, coalesce(p_rt, true), p_info, now())
    on conflict (id) do update set rt = excluded.rt, info = excluded.info, seen = now();
  if p_ev is not null and pg_column_size(p_ev) < 300 then
    update galeri_live set ev = p_ev, ev_at = now_ms where id = p_id;
  end if;
  if p_chat is not null and length(p_chat) between 1 and 140 then
    update galeri_live set chat = p_chat, chat_at = now_ms where id = p_id and now_ms - chat_at > 1500;
  end if;
  delete from galeri_live where seen < now() - interval '30 seconds';
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'rt', rt, 'info', info, 'ev', ev, 'ev_at', ev_at, 'chat', chat, 'chat_at', chat_at)), '[]'::jsonb)
    into res from galeri_live where id <> p_id and seen > now() - interval '15 seconds';
  return jsonb_build_object('now', now_ms, 'list', res);
end $$;
grant execute on function public.galeri_ping(text, boolean, jsonb, jsonb, text, boolean) to anon, authenticated;
