-- Galeri Kenangan: tanda admin yang terverifikasi + admin bisa mindahin pengunjung.
-- Butuh add_galeri_live.sql udah dijalankan duluan. Aman dijalankan ulang.
alter table public.galeri_live add column if not exists adm boolean not null default false;
alter table public.galeri_live add column if not exists cmd jsonb;
alter table public.galeri_live add column if not exists cmd_at bigint not null default 0;

create or replace function public.galeri_ping(p_id text, p_rt boolean, p_info jsonb, p_ev jsonb default null, p_chat text default null, p_leave boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare now_ms bigint := (extract(epoch from clock_timestamp())*1000)::bigint; res jsonb; am boolean := coalesce(public.is_admin(), false); my record;
begin
  if p_id is null or length(p_id) > 20 then return jsonb_build_object('now', now_ms, 'list', '[]'::jsonb); end if;
  if p_leave then delete from galeri_live where id = p_id; return jsonb_build_object('now', now_ms, 'list', '[]'::jsonb); end if;
  if p_info is null or pg_column_size(p_info) > 600 then p_info := '{}'; end if;
  insert into galeri_live(id, rt, info, adm, seen) values (p_id, coalesce(p_rt, true), p_info, am, now())
    on conflict (id) do update set rt = excluded.rt, info = excluded.info, adm = excluded.adm, seen = now();
  if p_ev is not null and pg_column_size(p_ev) < 300 then
    update galeri_live set ev = p_ev, ev_at = now_ms where id = p_id;
  end if;
  if p_chat is not null and length(p_chat) between 1 and 140 then
    update galeri_live set chat = p_chat, chat_at = now_ms where id = p_id and now_ms - chat_at > 1500;
  end if;
  delete from galeri_live where seen < now() - interval '30 seconds';
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'rt', rt, 'adm', adm, 'info', info, 'ev', ev, 'ev_at', ev_at, 'chat', chat, 'chat_at', chat_at)), '[]'::jsonb)
    into res from galeri_live where id <> p_id and seen > now() - interval '15 seconds';
  select cmd, cmd_at into my from galeri_live where id = p_id;
  return jsonb_build_object('now', now_ms, 'list', res, 'me_adm', am, 'cmd', my.cmd, 'cmd_at', my.cmd_at);
end $$;
grant execute on function public.galeri_ping(text, boolean, jsonb, jsonb, text, boolean) to anon, authenticated;

-- cuma admin: kirim perintah ke satu pengunjung (p_target = id) atau semua (p_target = '*')
create or replace function public.galeri_admin_cmd(p_target text, p_cmd jsonb, p_from text default null)
returns integer language plpgsql security definer set search_path = public as $$
declare now_ms bigint := (extract(epoch from clock_timestamp())*1000)::bigint; n integer;
begin
  if not coalesce(public.is_admin(), false) then raise exception 'khusus admin'; end if;
  if p_cmd is null or pg_column_size(p_cmd) > 300 then raise exception 'perintah nggak valid'; end if;
  update galeri_live set cmd = p_cmd, cmd_at = now_ms
    where (p_target = '*' and id is distinct from p_from) or id = p_target;
  get diagnostics n = row_count; return n;
end $$;
revoke all on function public.galeri_admin_cmd(text, jsonb, text) from public, anon;
grant execute on function public.galeri_admin_cmd(text, jsonb, text) to authenticated;
