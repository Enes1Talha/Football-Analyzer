begin;
alter table public.game_rooms add column league_code text references public.game_groups(code);
create index game_rooms_league_finished on public.game_rooms(league_code,finished_at) where league_code is not null;
-- Persist the league on every match, including rematches and game switches.
create function public.tag_league_match() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if TG_TABLE_NAME='game_group_rooms' then
  update public.game_rooms set league_code=new.group_code where code in
   (select s.code from public.game_sessions s where s.code=new.code union select s.current_code from public.game_sessions s where s.code=new.code);
 else
  update public.game_rooms r set league_code=g.group_code from public.game_group_rooms g
   where g.code=new.code and r.code=new.current_code;
 end if;
 return new;
end $$;
revoke all on function public.tag_league_match() from public,anon,authenticated;
create trigger tag_new_league_room after insert on public.game_group_rooms for each row execute function public.tag_league_match();
create trigger tag_league_rematch after update of current_code on public.game_sessions for each row execute function public.tag_league_match();
-- Only recover matches whose league association is recorded, never infer from opponents.
update public.game_rooms r set league_code=g.group_code from public.game_group_rooms g join public.game_sessions s on s.code=g.code
 where r.code=s.code or r.code=s.current_code;
-- Internal aggregation: no client-supplied date or direct table access.
create or replace function public.game_league_scores(p_code text,p_week date,p_kind text,p_game text) returns jsonb
language sql stable security definer set search_path='' as $$
 with members as (
  select m.user_id,m.joined_at,p.username from public.game_group_members m
  join public.game_profiles p on p.id=m.user_id where m.group_code=p_code
 ), daily_entries as (
  select user_id,day,completed_at,points,'clubs'::text as kind from public.game_daily_entries
  union all
  select user_id,day,completed_at,points,kind from public.game_solo_daily_entries
 ), daily_scores as (
  select m.user_id,coalesce(sum(e.points),0)::integer as points,count(e.completed_at)::integer as played
  from members m left join daily_entries e on e.user_id=m.user_id
   and e.day>=p_week and e.day<p_week+7 and e.completed_at>=m.joined_at
   and (p_kind='all' or e.kind=case when p_kind='daily' then p_game else p_kind end)
  group by m.user_id
 ), eligible as (
  select r.* from public.game_rooms r join members h on h.user_id=r.host_id join members a on a.user_id=r.guest_id
  where r.league_code=p_code and r.created_at>=greatest(h.joined_at,a.joined_at)
   and r.finished_at>=p_week::timestamp at time zone 'Europe/Istanbul'
   and r.finished_at<(p_week+7)::timestamp at time zone 'Europe/Istanbul'
   and (p_kind='all' or r.game_kind=p_kind) and p_kind<>'daily'
   and (r.game_kind<>'career' or r.career_match)
   and ((r.status='finished' and r.winner_id is not null)
    or (r.status='void' and r.game_kind='more_less' and r.winner_id is null
     and r.reason='Berabere. Galibiyet ve mağlubiyet değişmedi.'
     and r.comparison_data is not null and r.starts_at<=r.finished_at))
 ), match_scores as (
  select m.user_id,count(e.code)::integer as played,
   count(*) filter(where e.winner_id=m.user_id)::integer as wins,
   count(*) filter(where e.winner_id is not null and e.winner_id<>m.user_id)::integer as losses,
   count(e.code) filter(where e.winner_id is null)::integer as draws
  from members m left join eligible e on m.user_id in(e.host_id,e.guest_id) group by m.user_id
 ), scores as (
  select m.user_id as id,m.username,d.points as daily_points,d.played as daily_played,
   s.wins*100+s.draws*50 as match_points,s.played,s.wins,s.losses,s.draws,
   case when s.played=0 then 0 else round(100.0*s.wins/s.played)::integer end as win_rate,
   d.points+s.wins*100+s.draws*50 as points
  from members m join daily_scores d on d.user_id=m.user_id join match_scores s on s.user_id=m.user_id
 ), ranked as (select *,rank() over(order by points desc) as rank from scores)
 select coalesce(jsonb_agg(to_jsonb(r) order by r.rank,r.username),'[]'::jsonb) from ranked r;
$$;
revoke all on function public.game_league_scores(text,date,text,text) from public,anon,authenticated;

create or replace function public.game_league(p_action text default 'board',p_code text default '',p_value text default '',p_kind text default 'all',p_game text default 'clubs',p_previous boolean default false) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb; first_day date;
begin
 if p_kind is null or p_kind not in ('all','daily','clubs','anagram','career','more_less')
  or p_game is null or p_game not in ('clubs','anagram','career','more_less') then raise exception 'Geçersiz oyun.'; end if;
 -- Delegate account, membership, create/join limits and period selection.
 result:=public.game_group(p_action,p_code,p_value,case when p_kind='all' then 'daily' else p_kind end,p_previous);
 if p_action='list' then return result; end if;
 first_day:=(result->>'weekStart')::date;
 if first_day<date '2026-11-30' then
  if p_kind in ('all','daily') then result:=public.game_group_daily('board',result->>'code','',p_game,p_previous); end if;
  return result||jsonb_build_object('unified',false,'effectiveFrom','2026-11-30');
 end if;
 return result||jsonb_build_object('unified',true,'kind',p_kind,'effectiveFrom','2026-11-30',
  'board',public.game_league_scores(result->>'code',first_day,p_kind,p_game));
end $$;
revoke all on function public.game_league(text,text,text,text,text,boolean) from public,anon;
grant execute on function public.game_league(text,text,text,text,text,boolean) to authenticated;
notify pgrst,'reload schema';
commit;
