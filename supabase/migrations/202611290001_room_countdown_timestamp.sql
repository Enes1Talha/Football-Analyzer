-- Supply the same precise countdown deadline to both devices; hidden teams remain server-gated.
begin;
create or replace function public.game_room(p_action text,p_code text default '',p_value text default '') returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); r public.game_rooms%rowtype; c text:=upper(trim(p_code)); h boolean; visible boolean; t timestamptz:=clock_timestamp(); result jsonb; answer_name text; opponent_name text; incorrect boolean:=false;
begin
 if u is null then raise exception 'Önce giriş yap.';end if;
 if p_action='create_club_match' then
  result:=public.game_room_before_club_series('create','','');c:=result->>'code';
  update public.game_rooms set clubs_match=true where code=c returning * into r;
 else
  select * into r from public.game_rooms where code=c for update;
  if not found or not r.clubs_match then return public.game_room_before_club_series(p_action,p_code,p_value);end if;
  if p_action='join' and r.guest_id is null and r.host_id<>u and r.status='waiting' and r.created_at>t-interval '24 hours' then
   update public.game_rooms set guest_id=u where code=c returning * into r;
  end if;
  if u is distinct from r.host_id and u is distinct from r.guest_id then raise exception 'Bu oda sana ait değil.';end if;
 end if;
 h:=u=r.host_id;
 if r.status in ('waiting','playing') and r.created_at<=t-interval '24 hours' then
  update public.game_rooms set status='void',reason='Odanın süresi doldu.',finished_at=t where code=c returning * into r;
 end if;
 if p_action='next_round' and r.round_done and r.status='playing' then
  if p_value<>r.clubs_round::text then raise exception 'Tur değişti. Ekranı yenile.';end if;
  update public.game_rooms set host_ready=host_ready or h,guest_ready=guest_ready or not h where code=c returning * into r;
  if r.host_ready and r.guest_ready then
   update public.game_rooms set clubs_round=clubs_round+1,round_done=false,status='waiting',host_team=null,guest_team=null,host_ready=false,guest_ready=false,starts_at=null,answer=null,reason=null,host_attempt=null,guest_attempt=null where code=c returning * into r;
  end if;
 end if;
 if p_action='ready' and r.status='waiting' then
  if not exists(select 1 from public.game_players where p_value=any(clubs)) then raise exception 'Listeden bir takım seç.';end if;
  if (h and r.host_team is not null) or (not h and r.guest_team is not null) then raise exception 'Seçimin kilitlendi.';end if;
  update public.game_rooms set host_team=case when h then p_value else host_team end,guest_team=case when not h then p_value else guest_team end where code=c returning * into r;
  if r.host_team is not null and r.guest_team is not null then
   update public.game_rooms set status='playing',starts_at=t+interval '3 seconds' where code=c returning * into r;
  end if;
 end if;
 visible:=r.starts_at is not null and t>=r.starts_at;
 if r.status='playing' and not r.round_done and visible and (r.host_team=r.guest_team or not exists(select 1 from public.game_players where clubs @> array[r.host_team,r.guest_team])) then
  update public.game_rooms set status='waiting',starts_at=null,host_team=null,guest_team=null,reason='Bu eşleşmede cevap yok veya aynı takım seçildi. Tur sayılmadı; yeniden takım seçin.' where code=c returning * into r;visible:=false;
 end if;
 if p_action='answer' and r.status='playing' and not r.round_done then
  if not visible then raise exception 'Geri sayımı bekle.';end if;
  if coalesce(case when h then r.host_attempt else r.guest_attempt end,'epoch')>t-interval '1 second' then raise exception 'Yeni cevap için bir saniye bekle.';end if;
  update public.game_rooms set host_attempt=case when h then t else host_attempt end,guest_attempt=case when not h then t else guest_attempt end where code=c;
  select name into answer_name from public.game_players where id=p_value and clubs @> array[r.host_team,r.guest_team];
  if answer_name is null then incorrect:=true;
  else
   update public.game_rooms set host_score=host_score+case when h then 1 else 0 end,guest_score=guest_score+case when h then 0 else 1 end,round_done=true,host_ready=false,guest_ready=false,answer=answer_name,reason='Tur tamamlandı.',career_rounds=career_rounds||jsonb_build_array(jsonb_build_object('round',clubs_round,'winner',u,'answer',answer_name,'hostTeam',host_team,'guestTeam',guest_team)) where code=c returning * into r;
   if r.clubs_round=3 then
    update public.game_rooms set status='finished',winner_id=case when host_score>guest_score then host_id else guest_id end,finished_at=t,reason='Üç turluk maç tamamlandı.' where code=c returning * into r;
   end if;
  end if;
 end if;
 if p_action='leave' and r.status in ('waiting','playing') then
  if r.host_score+r.guest_score>0 or (r.status='playing' and visible) then
   update public.game_rooms set status='finished',winner_id=case when h then guest_id else host_id end,finished_at=t,reason='Rakip maçtan ayrıldı.' where code=c returning * into r;
  else update public.game_rooms set status='void',finished_at=t,reason='Maç başlamadan oda kapatıldı.' where code=c returning * into r;end if;
 end if;
 select username into opponent_name from public.game_profiles where id=case when h then r.guest_id else r.host_id end;
 return jsonb_build_object('code',c,'gameKind','clubs','clubsMatch',true,'status',r.status,'host',h,'opponent',opponent_name,'team',case when h then r.host_team else r.guest_team end,'opponentTeam',case when visible then case when h then r.guest_team else r.host_team end else null end,'opponentReady',case when r.round_done then case when h then r.guest_ready else r.host_ready end else case when h then r.guest_team is not null else r.host_team is not null end end,'ready',case when h then r.host_ready else r.guest_ready end,'remaining',case when r.starts_at is null then null else greatest(0,ceil(extract(epoch from r.starts_at-t)))::int end,'won',r.winner_id=u,'answer',r.answer,'reason',r.reason,'round',r.clubs_round,'roundDone',r.round_done,'myScore',case when h then r.host_score else r.guest_score end,'opponentScore',case when h then r.guest_score else r.host_score end,'roundWon',case when r.round_done then (r.career_rounds->-1->>'winner')::uuid=u else null end,'startsAt',extract(epoch from r.starts_at)*1000,'serverMs',extract(epoch from t)*1000,'incorrect',incorrect);
end $$;
revoke all on function public.game_room(text,text,text) from public,anon;
grant execute on function public.game_room(text,text,text) to authenticated;


commit;
