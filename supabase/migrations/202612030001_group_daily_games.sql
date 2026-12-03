begin;
create function public.game_group_daily(p_action text default 'board',p_code text default '',p_value text default '',p_game text default 'clubs',p_previous boolean default false) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb; rows_json jsonb; first_day date; c text;
begin
 if p_game is null or p_game not in ('clubs','anagram','career','more_less') then raise exception 'Geçersiz oyun.'; end if;
 -- Existing function enforces authentication, membership, capacity and group creation rules.
 result:=public.game_group(p_action,p_code,p_value,'daily',p_previous);
 if p_action='list' then return result; end if;
 c:=result->>'code';first_day:=(result->>'weekStart')::date;
 with entries as (
  select user_id,day,completed_at,points,points=100 as correct from public.game_daily_entries where p_game='clubs' and completed_at is not null
  union all
  select user_id,day,completed_at,points,correct from public.game_solo_daily_entries where kind=p_game and completed_at is not null
 ), scores as (
  select p.id,p.username,coalesce(sum(e.points),0)::integer as points,count(e.completed_at)::integer as played,
   count(*) filter(where e.correct)::integer as wins,0 as losses
  from public.game_group_members m join public.game_profiles p on p.id=m.user_id
  left join entries e on e.user_id=p.id and e.day>=first_day and e.day<first_day+7 and e.completed_at>=m.joined_at
  where m.group_code=c group by p.id,p.username
 ), ranked as (
  select *,rank() over(order by points desc) as rank from scores
 ) select coalesce(jsonb_agg(to_jsonb(r) order by r.rank,r.username),'[]'::jsonb) into rows_json from ranked r;
 return result||jsonb_build_object('kind','daily','game',p_game,'board',rows_json);
end $$;
revoke all on function public.game_group_daily(text,text,text,text,boolean) from public,anon;
grant execute on function public.game_group_daily(text,text,text,text,boolean) to authenticated;
commit;
