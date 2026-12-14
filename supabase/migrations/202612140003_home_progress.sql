create or replace function public.game_daily_progress() returns integer
language sql stable security definer set search_path = '' as $$
  with today as (select auth.uid() as uid, (now() at time zone 'Europe/Istanbul')::date as d)
  select count(*)::integer from (
    select 'clubs' from public.game_daily_entries e, today
    where e.user_id=uid and e.day=d and e.completed_at is not null
    union all
    select e.kind from public.game_solo_daily_entries e, today
    where e.user_id=uid and e.day=d and e.kind in ('career','anagram','more_less')
    and (e.completed_at is not null or (e.kind='anagram' and e.started_at + interval '20 seconds' <= now()))
  ) finished;
$$;
revoke all on function public.game_daily_progress() from public, anon;
grant execute on function public.game_daily_progress() to authenticated;
