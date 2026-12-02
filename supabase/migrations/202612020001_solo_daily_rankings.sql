begin;
create table public.game_solo_daily_questions (
 day date not null, kind text not null check(kind in ('anagram','career','more_less')),
 question jsonb not null, primary key(day,kind)
);
create table public.game_solo_daily_entries (
 user_id uuid not null references public.game_profiles(id), day date not null, kind text not null,
 started_at timestamptz not null default clock_timestamp(), completed_at timestamptz,
 revealed integer not null default 2 check(revealed>=2), points integer not null default 0 check(points between 0 and 100),
 correct boolean not null default false, primary key(user_id,day,kind),
 foreign key(day,kind) references public.game_solo_daily_questions(day,kind)
);
alter table public.game_solo_daily_questions enable row level security;
alter table public.game_solo_daily_entries enable row level security;
revoke all on public.game_solo_daily_questions,public.game_solo_daily_entries from public,anon,authenticated;
create index game_solo_daily_period on public.game_solo_daily_entries(kind,day);
create index game_daily_period on public.game_daily_entries(day);

create function public.game_solo_daily(p_kind text default 'clubs',p_action text default 'state',p_day text default '',p_answer text default '') returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); d date:=(clock_timestamp() at time zone 'Europe/Istanbul')::date;
 q jsonb; visible_q jsonb; e public.game_solo_daily_entries%rowtype; result jsonb; ok boolean:=false; total integer; pts integer; puzzle text;
begin
 if u is null or not exists(select 1 from public.game_profiles where id=u) then raise exception 'Önce giriş yap ve kullanıcı adını tamamla.'; end if;
 if p_kind is null or p_kind not in ('clubs','anagram','career','more_less') or p_action is null or p_action not in ('state','start','answer','pass','hint') then raise exception 'Geçersiz işlem.'; end if;
 if p_action<>'state' and p_day is distinct from d::text then raise exception 'Yeni gün başladı. Günlük yarışı yenile.'; end if;
 if p_kind='clubs' then
  if p_action='hint' then raise exception 'Bu oyunda ipucu yok.'; end if;
  result:=public.game_daily(p_action,p_day,p_answer);
  return result||jsonb_build_object('kind',p_kind,'serverMs',extract(epoch from clock_timestamp())*1000);
 end if;
 perform pg_advisory_xact_lock(hashtextextended('solo-daily:'||d::text||p_kind,0));
 select question into q from public.game_solo_daily_questions where day=d and kind=p_kind;
 if not found then
  if p_kind='anagram' then
   select jsonb_build_object('word',a.word,'playerName',a.player_name) into q from public.game_anagrams a
   order by (select count(*) from public.game_solo_daily_questions old where old.kind=p_kind and old.day>=d-30 and old.question->>'word'=a.word),md5(d::text||a.word) limit 1;
   select string_agg(ch,'' order by md5(d::text||n::text)) into puzzle from regexp_split_to_table(upper(public.game_answer_key(q->>'word')),'') with ordinality as letters(ch,n) where ch<>' ';
   if puzzle=replace(upper(public.game_answer_key(q->>'word')),' ','') then puzzle:=substr(puzzle,2)||left(puzzle,1); end if;
   q:=q||jsonb_build_object('puzzle',puzzle);
  elsif p_kind='career' then
   select c.data into q from public.game_careers c where exists(select 1 from public.game_players p where p.id=c.id)
   order by (select count(*) from public.game_solo_daily_questions old where old.kind=p_kind and old.day>=d-30 and old.question->>'id'=c.id),md5(d::text||c.id) limit 1;
  else
   select c.data into q from public.game_more_less_questions c
   order by (select count(*) from public.game_solo_daily_questions old where old.kind=p_kind and old.day>=d-30 and old.question->>'id'=c.id),md5(d::text||c.id) limit 1;
  end if;
  if q is null then raise exception 'Günlük soru hazırlanamadı.'; end if;
  insert into public.game_solo_daily_questions values(d,p_kind,q);
 end if;
 if p_action='start' then insert into public.game_solo_daily_entries(user_id,day,kind) values(u,d,p_kind) on conflict do nothing; end if;
 select * into e from public.game_solo_daily_entries where user_id=u and day=d and kind=p_kind for update;
 if p_action in ('answer','pass','hint') and e.user_id is null then raise exception 'Önce günlük yarışı başlat.'; end if;
 if e.user_id is not null and e.completed_at is null then
  if p_kind='anagram' and clock_timestamp()>=e.started_at+interval '20 seconds' then
   update public.game_solo_daily_entries set completed_at=clock_timestamp() where user_id=u and day=d and kind=p_kind returning * into e;
  elsif p_action='hint' then
   if p_kind<>'career' then raise exception 'Bu oyunda ipucu yok.'; end if;
   update public.game_solo_daily_entries set revealed=least(revealed+1,jsonb_array_length(q->'stages')) where user_id=u and day=d and kind=p_kind returning * into e;
  elsif p_action in ('answer','pass') then
   if p_action='answer' then
    if p_answer is null or length(trim(p_answer))=0 or length(p_answer)>100 then raise exception 'Bir cevap seç.'; end if;
    if p_kind='career' then
     if not exists(select 1 from public.game_players where id=p_answer) then raise exception 'Listeden bir oyuncu seç.'; end if;
     ok:=p_answer=q->>'id';
    elsif p_kind='anagram' then ok:=public.game_answer_key(p_answer) in (public.game_answer_key(q->>'word'),public.game_answer_key(q->>'playerName'));
    else
     if p_answer not in ('A','B','equal') then raise exception 'Geçerli bir seçenek seç.'; end if;
     ok:=p_answer=q->>'correctAnswer';
    end if;
   end if;
   pts:=case when not ok then 0 when p_kind='career' then case when e.revealed>=jsonb_array_length(q->'stages') then 0 else greatest(0,100-20*(e.revealed-2)) end else 100 end;
   update public.game_solo_daily_entries set points=pts,correct=ok,completed_at=clock_timestamp() where user_id=u and day=d and kind=p_kind returning * into e;
  end if;
 end if;
 visible_q:=null;
 if e.user_id is not null then
  if e.completed_at is not null then visible_q:=q;
  elsif p_kind='anagram' then visible_q:=jsonb_build_object('puzzle',q->'puzzle');
  elsif p_kind='career' then
   select jsonb_build_object('stages',jsonb_agg(stage order by n),'total',jsonb_array_length(q->'stages')) into visible_q from jsonb_array_elements(q->'stages') with ordinality as x(stage,n) where n<=e.revealed;
  else visible_q:=q-'id'-'valueA'-'valueB'-'correctAnswer'-'source'-'sources'; end if;
 end if;
 return jsonb_build_object('kind',p_kind,'day',d,'started',e.user_id is not null,'completed',e.completed_at is not null,'points',coalesce(e.points,0),'correct',e.correct,
 'question',visible_q,'revealed',e.revealed,'availablePoints',case when p_kind='career' and e.user_id is not null then case when e.revealed>=jsonb_array_length(q->'stages') then 0 else greatest(0,100-20*(e.revealed-2)) end else 100 end,
 'endsAt',case when p_kind='anagram' and e.user_id is not null then extract(epoch from e.started_at+interval '20 seconds')*1000 else null end,
 'serverMs',extract(epoch from clock_timestamp())*1000);
end $$;
revoke all on function public.game_solo_daily(text,text,text,text) from public,anon;
grant execute on function public.game_solo_daily(text,text,text,text) to authenticated;

create function public.game_solo_board(p_kind text default 'clubs',p_period text default 'week') returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); d date:=(clock_timestamp() at time zone 'Europe/Istanbul')::date; first_day date; last_day date; rows_json jsonb; own jsonb; participants integer;
begin
 if u is null or not exists(select 1 from public.game_profiles where id=u) then raise exception 'Sıralama için giriş yap ve kullanıcı adını tamamla.'; end if;
 if p_kind is null or p_kind not in ('clubs','anagram','career','more_less') or p_period is null or p_period not in ('day','week','previous') then raise exception 'Geçersiz sıralama.'; end if;
 first_day:=case when p_period='day' then d else date_trunc('week',d::timestamp)::date-case when p_period='previous' then 7 else 0 end end;
 last_day:=first_day+case when p_period='day' then 1 else 7 end;
 with entries as (
  select user_id,day,points from public.game_daily_entries where p_kind='clubs' and completed_at is not null
  union all
  select user_id,day,points from public.game_solo_daily_entries where kind=p_kind and completed_at is not null
 ), scores as (
  select p.id,p.username,sum(e.points)::integer as points,count(*)::integer as played from entries e join public.game_profiles p on p.id=e.user_id
  where e.day>=first_day and e.day<last_day group by p.id,p.username
 ), ranked as (
  select username,points,played,rank() over(order by points desc) as rank,id=u as me from scores
 ) select coalesce((select jsonb_agg(to_jsonb(t) order by t.rank,t.username) from (select * from ranked order by rank,username limit 100) t),'[]'::jsonb),
 (select to_jsonb(r) from ranked r where me),(select count(*)::integer from ranked) into rows_json,own,participants;
 return jsonb_build_object('kind',p_kind,'period',p_period,'from',first_day,'until',last_day-1,'rows',rows_json,'me',own,'participants',participants);
end $$;
revoke all on function public.game_solo_board(text,text) from public,anon;
grant execute on function public.game_solo_board(text,text) to authenticated;
commit;
