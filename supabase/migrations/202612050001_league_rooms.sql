begin;
create table public.game_group_rooms (
 code text primary key references public.game_sessions(code),
 group_code text not null references public.game_groups(code),
 created_at timestamptz not null default clock_timestamp()
);
create index game_group_rooms_group on public.game_group_rooms(group_code);
alter table public.game_group_rooms enable row level security;
revoke all on public.game_group_rooms from public,anon,authenticated;

-- The legacy RPC remains available for old clients, with the same membership gate.
alter function public.game_room(text,text,text) rename to game_room_before_leagues;
revoke all on function public.game_room_before_leagues(text,text,text) from public,anon,authenticated;
create function public.game_room(p_action text,p_code text default '',p_value text default '') returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 if exists(select 1 from public.game_group_rooms gr join public.game_sessions s on s.code=gr.code
   where (s.current_code=upper(trim(p_code)) or s.code=upper(trim(p_code)))
    and not exists(select 1 from public.game_group_members m where m.group_code=gr.group_code and m.user_id=auth.uid())) then
  raise exception 'Bu odaya girmek için önce lige katıl.';
 end if;
 return public.game_room_before_leagues(p_action,p_code,p_value);
end $$;
revoke all on function public.game_room(text,text,text) from public,anon;
grant execute on function public.game_room(text,text,text) to authenticated;

alter function public.game_session(text,text,text,text,integer) rename to game_session_before_leagues;
revoke all on function public.game_session_before_leagues(text,text,text,text,integer) from public,anon,authenticated;
create function public.game_session(p_action text,p_code text default '',p_value text default '',p_match text default '',p_round integer default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb; league jsonb;
begin
 select jsonb_build_object('code',g.code,'name',g.name) into league
 from public.game_group_rooms gr join public.game_groups g on g.code=gr.group_code
 where gr.code=upper(trim(p_code));
 if league is not null and not exists(select 1 from public.game_group_members where group_code=league->>'code' and user_id=auth.uid()) then
  raise exception 'Bu odaya girmek için önce lige katıl.';
 end if;
 result:=public.game_session_before_leagues(p_action,p_code,p_value,p_match,p_round);
 return result||jsonb_build_object('league',league);
end $$;
revoke all on function public.game_session(text,text,text,text,integer) from public,anon;
grant execute on function public.game_session(text,text,text,text,integer) to authenticated;

create function public.game_group_room(p_action text default 'list',p_group text default '',p_kind text default 'clubs',p_difficulty text default 'easy') returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); c text:=upper(trim(p_group)); result jsonb; items jsonb; existing text; league_name text;
begin
 if u is null or not exists(select 1 from public.game_group_members where group_code=c and user_id=u) then raise exception 'Önce lige katıl.'; end if;
 select name into league_name from public.game_groups where code=c;
 if p_action='create' then
  if p_kind is null or p_kind not in ('clubs','anagram','career','more_less') or p_difficulty is null or p_difficulty not in ('easy','medium','hard') then raise exception 'Geçerli bir oyun ve zorluk seç.'; end if;
  perform pg_advisory_xact_lock(hashtextextended('league-room:'||u::text,0));
  select s.code into existing from public.game_group_rooms gr join public.game_sessions s on s.code=gr.code
   join public.game_rooms r on r.code=s.current_code
   where gr.group_code=c and (s.host_id=u or s.guest_id=u) and r.status in ('waiting','playing') and r.created_at>clock_timestamp()-interval '24 hours'
   order by gr.created_at desc limit 1;
  if existing is not null then return public.game_session('state',existing); end if;
  result:=public.game_session(case p_kind when 'clubs' then 'create' when 'anagram' then 'create_anagram' when 'career' then 'create_career_match' else 'create_more_less' end,'',p_difficulty);
  insert into public.game_group_rooms(code,group_code) values(result->>'code',c);
  return result||jsonb_build_object('league',jsonb_build_object('code',c,'name',league_name));
 elsif p_action<>'list' or p_action is null then raise exception 'Geçersiz işlem.'; end if;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) into items from (
  select s.code,p.username as host,r.game_kind as kind,r.difficulty,
   (s.host_id=u or s.guest_id=u) as mine,s.guest_id is null as available,r.status,gr.created_at
  from public.game_group_rooms gr join public.game_sessions s on s.code=gr.code
  join public.game_rooms r on r.code=s.current_code join public.game_profiles p on p.id=s.host_id
  where gr.group_code=c and r.created_at>clock_timestamp()-interval '24 hours'
   and (r.status in ('waiting','playing') or (r.status='finished' and (s.host_id=u or s.guest_id=u)))
 ) x;
 return jsonb_build_object('rooms',items);
end $$;
revoke all on function public.game_group_room(text,text,text,text) from public,anon;
grant execute on function public.game_group_room(text,text,text,text) to authenticated;
notify pgrst,'reload schema';
commit;
