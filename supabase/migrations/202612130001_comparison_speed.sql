begin;
create or replace function public.game_room_before_club_series(p_action text,p_code text default '',p_value text default '') returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); r public.game_rooms%rowtype; c text:=upper(trim(p_code));
 h boolean; t timestamptz; q jsonb; out_q jsonb; result jsonb; opponent_name text; done boolean; hc boolean; gc boolean; host_first boolean; prefer_equal boolean;
begin
 if u is null then raise exception 'Önce giriş yap.'; end if;
 if not exists(select 1 from public.game_profiles where id=u) then raise exception 'Önce kullanıcı adını oluştur.'; end if;
 if p_action='create_more_less' then
  perform pg_advisory_xact_lock(hashtextextended(u::text,0));
  if (select count(*) from public.game_rooms where host_id=u and status in ('waiting','playing') and created_at>now()-interval '24 hours')>=5 then raise exception 'Önce açık odalarından birini kapat.'; end if;
  loop
   c:=upper(substr(replace(gen_random_uuid()::text,'-',''),1,8));
   begin insert into public.game_rooms(code,host_id,game_kind) values(c,u,'more_less') returning * into r;exit;
   exception when unique_violation then null;end;
  end loop;
 else
  select * into r from public.game_rooms where code=c for update;
  if not found or r.game_kind<>'more_less' then return public.game_room_before_more_less(p_action,p_code,p_value);end if;
  if p_action='join' and r.guest_id is null and r.host_id<>u and r.status='waiting' and r.created_at>now()-interval '24 hours' then
   update public.game_rooms set guest_id=u where code=c returning * into r;
  end if;
  if u is distinct from r.host_id and u is distinct from r.guest_id then raise exception 'Bu oda sana ait değil.';end if;
 end if;
 h:=u=r.host_id;t:=clock_timestamp();
 if r.status in ('waiting','playing') and r.created_at<=t-interval '24 hours' then
  update public.game_rooms set status='void',reason='Odanın süresi doldu.',finished_at=t where code=c returning * into r;
 end if;
 if p_action='rematch' then
  if r.status not in ('finished','void') or r.guest_id is null then raise exception 'Önce maçı tamamla.';end if;
  if r.rematch_code is null then
   result:=public.game_room('create_more_less','','');
   update public.game_rooms set guest_id=case when h then r.guest_id else r.host_id end where code=result->>'code';
   update public.game_rooms set rematch_code=result->>'code' where code=c returning * into r;
  end if;
  return public.game_room('state',r.rematch_code,'');
 end if;
 if p_action='ready' and r.status='waiting' then
  update public.game_rooms set host_ready=host_ready or h,guest_ready=guest_ready or not h where code=c returning * into r;
  if r.host_ready and r.guest_ready and r.guest_id is not null then
   prefer_equal:=random()<0.05;
   select data into q from public.game_more_less_questions
   where id is distinct from (select comparison_data->>'id' from public.game_rooms where rematch_code=c limit 1)
   order by ((data->>'correctAnswer'='equal')=prefer_equal) desc, random() limit 1;
   if q is null then raise exception 'Henüz soru yok.';end if;
   update public.game_rooms set comparison_data=q,status='playing',starts_at=t+interval '3 seconds',ends_at=t+interval '23 seconds' where code=c returning * into r;
  end if;
 end if;
 -- FOR UPDATE serializes both submissions. Choices are immutable and the
 -- second submission resolves the match in this same transaction.
 host_first:=r.host_choice is not null;
 if p_action='more_less_answer' and r.status='playing' and t<r.ends_at then
  if t<r.starts_at then raise exception 'Geri sayımı bekle.';end if;
  if p_value is null or p_value not in ('A','B','equal') then raise exception 'İki oyuncudan birini veya Eşit seç.';end if;
  update public.game_rooms set host_choice=case when h then coalesce(host_choice,p_value) else host_choice end,
   guest_choice=case when not h then coalesce(guest_choice,p_value) else guest_choice end where code=c returning * into r;
 end if;
 if r.status='playing' and (t>=r.ends_at or (r.host_choice is not null and r.guest_choice is not null)) then
  hc:=coalesce(r.host_choice=r.comparison_data->>'correctAnswer',false);gc:=coalesce(r.guest_choice=r.comparison_data->>'correctAnswer',false);
  update public.game_rooms set status=case when hc or gc then 'finished' else 'void' end,
   winner_id=case when hc and (not gc or host_first) then host_id when gc then guest_id else null end,
   answer=(r.comparison_data->>'playerA')||': '||(r.comparison_data->>'valueA')||' · '||(r.comparison_data->>'playerB')||': '||(r.comparison_data->>'valueB'),
   reason=case when hc and gc then 'İkiniz de bildiniz. İlk doğru cevabı veren kazandı.' when hc<>gc then 'Hangisi Daha Fazla · Tek doğru seçim kazandı.' else 'Berabere. Galibiyet ve mağlubiyet değişmedi.' end,
   finished_at=t where code=c returning * into r;
 end if;
 if p_action='leave' and r.status in ('waiting','playing') then
  update public.game_rooms set status=case when r.starts_at is not null and t>=r.starts_at then 'finished' else 'void' end,
   winner_id=case when r.starts_at is not null and t>=r.starts_at then case when h then guest_id else host_id end else null end,
   reason='Hangisi Daha Fazla · Oyuncu odadan ayrıldı.',finished_at=t where code=c returning * into r;
 end if;
 done:=r.status in ('finished','void');
 if done then out_q:=r.comparison_data;
 elsif t>=r.starts_at then out_q:=r.comparison_data-'valueA'-'valueB'-'correctAnswer'-'source';end if;
 select username into opponent_name from public.game_profiles where id=case when h then r.guest_id else r.host_id end;
 return jsonb_build_object('code',c,'gameKind','more_less','status',r.status,'host',h,'opponent',opponent_name,
  'ready',case when h then r.host_ready else r.guest_ready end,'opponentReady',case when h then r.guest_ready else r.host_ready end,
  'question',out_q,'myChoice',case when h then r.host_choice else r.guest_choice end,
  'opponentAnswered',case when h then r.guest_choice is not null else r.host_choice is not null end,
  'opponentChoice',case when done then case when h then r.guest_choice else r.host_choice end end,
  'won',case when r.winner_id is not null then r.winner_id=u end,'answer',r.answer,'reason',r.reason,
  'serverMs',extract(epoch from t)*1000,'startsAt',extract(epoch from r.starts_at)*1000,'endsAt',extract(epoch from r.ends_at)*1000);
end $$;
revoke all on function public.game_room_before_club_series(text,text,text) from public,anon,authenticated;
create or replace function public.game_solo_daily(p_kind text default 'clubs',p_action text default 'state',p_day text default '',p_answer text default '') returns jsonb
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
   -- One shared equal day per 20 days. Already assigned questions stay fixed.
   order by ((c.data->>'correctAnswer'='equal')=((d-date '2026-12-01')%20=0)) desc, (select count(*) from public.game_solo_daily_questions old where old.kind=p_kind and old.day>=d-30 and old.question->>'id'=c.id),md5(d::text||c.id) limit 1;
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
  else visible_q:=jsonb_build_object('prompt',q->'prompt','playerA',q->'playerA','playerB',q->'playerB','period',q->'period','unit',q->'unit'); end if;
 end if;
 return jsonb_build_object('kind',p_kind,'day',d,'started',e.user_id is not null,'completed',e.completed_at is not null,'points',coalesce(e.points,0),'correct',e.correct,
 'question',visible_q,'revealed',e.revealed,'availablePoints',case when p_kind='career' and e.user_id is not null then case when e.revealed>=jsonb_array_length(q->'stages') then 0 else greatest(0,100-20*(e.revealed-2)) end else 100 end,
 'endsAt',case when p_kind='anagram' and e.user_id is not null then extract(epoch from e.started_at+interval '20 seconds')*1000 else null end,
 'serverMs',extract(epoch from clock_timestamp())*1000);
end $$;
revoke all on function public.game_solo_daily(text,text,text,text) from public,anon;
grant execute on function public.game_solo_daily(text,text,text,text) to authenticated;
commit;
