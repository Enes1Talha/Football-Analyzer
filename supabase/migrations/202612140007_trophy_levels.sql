begin;
-- Only the signed-in player's totals. Count each Istanbul calendar day once.
create or replace function public.game_achievements(p_details boolean default false)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); today date:=(now() at time zone 'Europe/Istanbul')::date;
 monday date:=date_trunc('week',today::timestamp)::date;
 streak int; best int; wins int; played int; run int; gems int; titles jsonb;
 clubs int; anagram int; career int; comparison int; opponents int; sweeps int; perfect int;
begin
 if u is null then raise exception 'Önce giriş yap.'; end if;
 with days as (
  select day from public.game_daily_entries where user_id=u and completed_at is not null and day<=today
  union
  select day from public.game_solo_daily_entries where user_id=u and day<=today
   and (completed_at is not null or (kind='anagram' and started_at+interval '20 seconds'<=now()))
 ), grouped as (
  select day,day-row_number() over(order by day)::int as series from days
 ), runs as (
  select max(day) last_day,count(*) n from grouped group by series
 )
 select coalesce(max(n) filter(where last_day>=today-1),0),coalesce(max(n),0) into streak,best from runs;
 if not coalesce(p_details,false) then return jsonb_build_object('streak',streak); end if;

 with matches as (
  select winner_id=u as won,game_kind,clubs_match,host_score,guest_score,
   case when host_id=u then guest_id else host_id end as opponent, count(*) filter(where winner_id is distinct from u)
   over(order by finished_at,code) as series
  from public.game_rooms where u in(host_id,guest_id) and guest_id is not null and finished_at is not null
   and ((status='finished' and winner_id is not null) or
    (status='void' and game_kind='more_less' and reason='Berabere. Galibiyet ve mağlubiyet değişmedi.' and comparison_data is not null))
 )
 select count(*),count(*) filter(where won),coalesce((select max(n) from
  (select count(*) n from matches where won group by series) a),0),
 count(*) filter(where won and game_kind='clubs'),
 count(*) filter(where won and game_kind='anagram'),
 count(*) filter(where won and game_kind='career'),
 count(*) filter(where won and game_kind='more_less'),
 count(distinct opponent) filter(where won),
 count(*) filter(where won and clubs_match and game_kind='clubs' and
   greatest(host_score,guest_score)=3 and least(host_score,guest_score)=0)
 into played,wins,run,clubs,anagram,career,comparison,opponents,sweeps from matches;

 select count(*) into perfect from (
  select c.day from public.game_daily_entries c
  join public.game_solo_daily_entries e using(user_id,day)
  where c.user_id=u and c.day<=today and c.completed_at is not null and c.points=100
   and e.completed_at is not null and e.points=100 and e.kind in ('career','anagram','more_less')
  group by c.day having count(distinct e.kind)=3
 ) full_days;

 select count(*) into gems from public.game_discoveries where user_id=u and bonus>0;

 -- Reuse the same standings as the weekly league board. No open or zero-point weeks.
 with weeks as (
  select g.name,g.code,w::date week
  from public.game_group_members m join public.game_groups g on g.code=m.group_code
  cross join lateral generate_series(date_trunc('week',m.joined_at at time zone 'Europe/Istanbul'),
    monday::timestamp-interval '7 days',interval '7 days') w
  where m.user_id=u and exists(select 1 from public.game_group_members other
    where other.group_code=m.group_code and other.user_id<>u
    and other.joined_at < (w+interval '7 days') at time zone 'Europe/Istanbul')
 ), champions as (
  select name,week,(entry->>'points')::int points from weeks
  cross join lateral jsonb_array_elements(public.game_league_scores(code,week,'all','clubs')) entry
  where entry->>'id'=u::text and entry->>'rank'='1' and (entry->>'points')::int>0
 )
 select coalesce(jsonb_agg(to_jsonb(c) order by week desc,name),'[]'::jsonb) into titles from champions c;
 return jsonb_build_object('streak',streak,'best',best,'wins',wins,'played',played,
  'run',run,'gems',gems,'titles',titles,
  'byGame',jsonb_build_object('clubs',clubs,'career',career,'anagram',anagram,'more_less',comparison),
  'opponents',opponents,'sweeps',sweeps,'perfect',perfect);
end $$;
revoke all on function public.game_achievements(boolean) from public,anon;
grant execute on function public.game_achievements(boolean) to authenticated;
notify pgrst,'reload schema';
commit;
