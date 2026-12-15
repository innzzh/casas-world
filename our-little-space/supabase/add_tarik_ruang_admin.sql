-- Admin bisa narik orang ke Ruang Admin (link lagu sementara ikut dikirim, jadi batas ukuran perintah dinaikkan).
create or replace function public.galeri_admin_cmd(p_target text, p_cmd jsonb, p_from text default null)
returns integer language plpgsql security definer set search_path = public as $$
declare now_ms bigint := (extract(epoch from clock_timestamp())*1000)::bigint; n integer;
begin
  if not coalesce(public.is_admin(), false) then raise exception 'khusus admin'; end if;
  if p_cmd is null or pg_column_size(p_cmd) > 2000 then raise exception 'perintah nggak valid'; end if;
  update galeri_live set cmd = p_cmd, cmd_at = now_ms
    where (p_target = '*' and id is distinct from p_from) or id = p_target;
  get diagnostics n = row_count; return n;
end $$;
revoke all on function public.galeri_admin_cmd(text, jsonb, text) from public, anon;
grant execute on function public.galeri_admin_cmd(text, jsonb, text) to authenticated;
