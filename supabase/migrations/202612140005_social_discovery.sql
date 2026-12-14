begin;
create table public.game_presence (
 user_id uuid primary key references public.game_profiles(id) on delete cascade,
 seen timestamptz not null, visible boolean not null default true
);
create table public.game_challenges (
 id uuid primary key default gen_random_uuid(),
 sender uuid not null references public.game_profiles(id) on delete cascade,
 recipient uuid not null references public.game_profiles(id) on delete cascade,
 kind text not null check(kind in ('clubs','career','anagram','more_less')),
 created timestamptz not null default now(), expires timestamptz not null default now()+interval '60 seconds',
 status text not null default 'pending' check(status in ('pending','accepted','declined','cancelled','joined')),
 room_code text, check(sender<>recipient)
);
create index game_challenges_sender on public.game_challenges(sender,created desc);
create index game_challenges_recipient on public.game_challenges(recipient,expires);
create index if not exists game_sessions_host_guest on public.game_sessions(host_id,guest_id);
create index if not exists game_sessions_guest_host on public.game_sessions(guest_id,host_id);
alter table public.game_presence enable row level security;
alter table public.game_challenges enable row level security;
revoke all on public.game_presence,public.game_challenges from public,anon,authenticated;

create table public.game_friendships(
 sender uuid not null references public.game_profiles(id) on delete cascade,
 recipient uuid not null references public.game_profiles(id) on delete cascade,
 status text not null default 'pending' check(status in ('pending','friends','closed')),
 changed timestamptz not null default now(),
 check(sender<>recipient), primary key(sender,recipient)
);
create unique index game_friend_pair on public.game_friendships(least(sender,recipient),greatest(sender,recipient));
create index game_friend_received on public.game_friendships(recipient,status);
alter table public.game_friendships enable row level security;
revoke all on public.game_friendships from public,anon,authenticated;

-- Never expose a global presence directory or other players' activity times.
create function public.game_contacts(me uuid) returns table(peer uuid)
language sql stable set search_path='' as $$
 select case when f.sender=me then f.recipient else f.sender end from public.game_friendships f
 where (f.sender=me or f.recipient=me) and f.status='friends'
 union
 select b.user_id from public.game_group_members a join public.game_group_members b using(group_code)
 where a.user_id=me and b.user_id<>me
 union
 select case when s.host_id=me then s.guest_id else s.host_id end
 from public.game_sessions s join public.game_rooms r on r.code=s.current_code
 where (s.host_id=me or s.guest_id=me) and s.guest_id is not null
 and (r.status='finished' or r.starts_at is not null or s.current_code<>s.code)
$$;
revoke all on function public.game_contacts(uuid) from public,anon,authenticated;

create function public.game_social(p_action text default 'poll',p_id uuid default null,p_kind text default 'clubs',p_username text default '')
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); t timestamptz:=clock_timestamp(); v boolean; item public.game_challenges%rowtype;
 relation public.game_friendships%rowtype; target_id uuid; contacts jsonb; people jsonb; pending jsonb; state jsonb; note text;
begin
 if u is null or not exists(select 1 from public.game_profiles where id=u) then raise exception 'Önce profil oluştur.'; end if;
 if p_action not in ('add_friend','accept_friend','reject_friend','withdraw_friend','remove_friend','poll','hide','show','away','send','accept','decline','cancel') then raise exception 'Geçersiz işlem.';end if;
 if p_action='away' then
  update public.game_presence set seen=t-interval '1 minute' where user_id=u;
  return '{}'::jsonb;
 end if;
 if p_action in ('add_friend','accept_friend','reject_friend','withdraw_friend','remove_friend') then
  if p_action='add_friend' then
   select id into target_id from public.game_profiles where username=lower(ltrim(trim(p_username),'@'));
   if target_id is null then raise exception 'Bu kullanıcı adı bulunamadı.';end if;
  else target_id:=p_id;
  end if;
  if target_id is null or target_id=u then raise exception 'Başka bir oyuncu seç.';end if;
  perform 1 from public.game_profiles where id in (u,target_id) order by id for update;
  select * into relation from public.game_friendships
   where (sender=u and recipient=target_id) or (sender=target_id and recipient=u) for update;
  if p_action='add_friend' then
   if relation.status='friends' then raise exception 'Zaten arkadaşsınız.';end if;
   if relation.status='pending' then raise exception 'Bekleyen bir arkadaşlık isteği var.';end if;
   if relation.status='closed' and relation.sender=u and relation.changed>t-interval '24 hours' then
    raise exception 'Tekrar istek göndermek için 24 saat bekle.';
   end if;
   if (select count(*) from public.game_friendships where sender=u and status='pending')>=30 then
    raise exception 'Önce bekleyen isteklerini kontrol et.';
   end if;
   delete from public.game_friendships where sender=relation.sender and recipient=relation.recipient;
   insert into public.game_friendships(sender,recipient) values(u,target_id);
   note:='Arkadaşlık isteği gönderildi.';
  elsif p_action='accept_friend' and relation.recipient=u and relation.status='pending' then
   update public.game_friendships set status='friends',changed=t where sender=target_id and recipient=u;
   note:='Artık arkadaşsınız.';
  elsif p_action='withdraw_friend' and relation.sender=u and relation.status='pending' then
   delete from public.game_friendships where sender=u and recipient=target_id;
   note:='İstek geri çekildi.';
  elsif (p_action='reject_friend' and relation.recipient=u and relation.status='pending')
    or (p_action='remove_friend' and relation.status='friends') then
   update public.game_friendships set status='closed',sender=target_id,recipient=u,changed=t
    where sender=relation.sender and recipient=relation.recipient;
   update public.game_challenges set status='cancelled' where status='pending'
    and sender in (u,target_id) and recipient in (u,target_id);
   note:=case when p_action='remove_friend' then 'Arkadaş listesinden çıkarıldı.' else 'İstek reddedildi.' end;
  else raise exception 'İstek artık geçerli değil.';
  end if;
 end if;
 if p_action='send' then
  if p_id is null or p_id=u or not exists(select 1 from public.game_contacts(u) where peer=p_id) then raise exception 'Bu oyuncuya davet gönderilemez.';end if;
  perform 1 from public.game_profiles where id in (u,p_id) order by id for update;
 end if;
 insert into public.game_presence(user_id,seen,visible) values(u,t,p_action<>'hide')
 on conflict(user_id) do update set seen=excluded.seen,
 visible=case when p_action='hide' then false when p_action='show' then true else game_presence.visible end
 returning visible into v;
 if p_action='hide' then
  update public.game_challenges set status='cancelled' where u in (sender,recipient) and status='pending' and expires>t;
 end if;
 if p_action='send' then
  if not v or not exists(select 1 from public.game_presence where user_id=p_id and visible and seen>t-interval '30 seconds') then raise exception 'Oyuncu şu anda müsait değil.';end if;
  if exists(select 1 from public.game_challenges where expires>t and status in ('pending','accepted') and (sender in (u,p_id) or recipient in (u,p_id))) then raise exception 'Bekleyen bir davet var.';end if;
  if exists(select 1 from public.game_challenges where sender=u and created>t-interval '10 seconds') then raise exception 'Yeni davet için birkaç saniye bekle.';end if;
  insert into public.game_challenges(sender,recipient,kind) values(u,p_id,p_kind);
 elsif p_action in ('accept','decline','cancel') then
  select * into item from public.game_challenges where id=p_id and status='pending' and expires>t
   and (case when p_action='cancel' then sender else recipient end)=u for update;
  if not found then raise exception 'Davet artık geçerli değil.';end if;
  if p_action='accept' then
   if not exists(select 1 from public.game_presence where user_id=item.sender and visible and seen>t-interval '30 seconds')
     or not exists(select 1 from public.game_contacts(u) where peer=item.sender) then raise exception 'Rakip artık müsait değil.';end if;
   state:=public.game_session(case item.kind when 'clubs' then 'create' when 'career' then 'create_career_match'
       when 'anagram' then 'create_anagram' else 'create_more_less' end,'',case when item.kind='anagram' then 'medium' else '' end);
   update public.game_challenges set room_code=state->>'code',status='accepted',expires=t+interval '60 seconds' where id=p_id;
   return jsonb_build_object('room',state);
  end if;
  update public.game_challenges set status=case when p_action='cancel' then 'cancelled' else 'declined' end where id=p_id;
 end if;
 select * into item from public.game_challenges where (sender=u or recipient=u) and expires>t
 and (status='pending' or (sender=u and status in ('accepted','declined'))) order by created desc limit 1 for update;
 if found then
  if item.status='accepted' then
   state:=public.game_session('join',item.room_code);
   update public.game_challenges set status='joined' where id=item.id;
   return jsonb_build_object('room',state);
  elsif item.status='declined' then
   note:='Davet reddedildi.';
   update public.game_challenges set expires=t where id=item.id;
  else
   select jsonb_build_object('id',item.id,'name',username,'mine',item.sender=u,'kind',item.kind,
     'seconds',ceil(extract(epoch from item.expires-t))) into pending
    from public.game_profiles where id=case when item.sender=u then item.recipient else item.sender end;
  end if;
 end if;
 if v then
  select jsonb_agg(jsonb_build_object('id',p.id,'name',p.username) order by p.username) into people
  from public.game_contacts(u) c join public.game_profiles p on p.id=c.peer
  join public.game_presence o on o.user_id=c.peer where o.visible and o.seen>t-interval '30 seconds';
 end if;
 select jsonb_agg(jsonb_build_object('id',p.id,'name',p.username,'status',
  case when f.status='friends' then 'friends' when f.sender=u then 'sent' else 'received' end) order by p.username)
 into contacts from public.game_friendships f join public.game_profiles p
 on p.id=case when f.sender=u then f.recipient else f.sender end
 where (f.sender=u or f.recipient=u) and f.status<>'closed';
 return jsonb_build_object('contacts',coalesce(contacts,'[]'::jsonb),'visible',v,'online',coalesce(people,'[]'::jsonb),'invite',pending,'note',note);
end $$;
revoke all on function public.game_social(text,uuid,text,text) from public,anon;
grant execute on function public.game_social(text,uuid,text,text) to authenticated;

-- Only server-confirmed correct answers count. One first vote per user and pair.
create table public.game_discoveries(
 user_id uuid not null references public.game_profiles(id) on delete cascade,
 event_key text not null, team_a text not null, team_b text not null, player text not null,
 first_vote boolean not null, sample_size integer not null, picks integer not null, bonus integer not null,
 primary key(user_id,event_key)
);
alter table public.game_discoveries enable row level security;
revoke all on public.game_discoveries from public,anon,authenticated;
create unique index discovery_votes on public.game_discoveries(team_a,team_b,user_id) where first_vote;
create unique index discovery_once on public.game_discoveries(user_id,team_a,team_b,player) where bonus>0;

create function public.record_discovery() returns trigger language plpgsql security definer set search_path='' as $$
declare uid uuid; a text; b text; picked text; event text; n int; votes int; points int:=0; first_pick boolean;
begin
 if tg_table_name='game_rooms' then
  if not new.clubs_match or old.round_done or not new.round_done or new.answer is null then return new;end if;
  uid:=(new.career_rounds->-1->>'winner')::uuid;
  a:=least(new.host_team,new.guest_team); b:=greatest(new.host_team,new.guest_team);
  picked:=new.answer; event:='match/'||new.code||'/'||new.clubs_round;
 else
  if old.completed_at is not null or new.completed_at is null or new.points<=0 then return new;end if;
  uid:=new.user_id;
  select least(team_a,team_b),greatest(team_a,team_b) into a,b from public.game_daily_questions where day=new.day;
  select name into picked from public.game_players where id=new.selected_id;
  event:='daily/'||new.day;
 end if;
 if uid is null or picked is null or a is null or b is null then return new;end if;
 perform pg_advisory_xact_lock(hashtext(a),hashtext(b));
 select count(*),count(*) filter(where player=picked) into n,votes from public.game_discoveries
 where team_a=a and team_b=b and first_vote and user_id<>uid;
 first_pick:=not exists(select 1 from public.game_discoveries where user_id=uid and team_a=a and team_b=b and first_vote);
 if n>=10 and votes*10<=n and not exists(select 1 from public.game_discoveries
   where user_id=uid and team_a=a and team_b=b and player=picked and bonus>0) then points:=10;end if;
 insert into public.game_discoveries values(uid,event,a,b,picked,first_pick,n,votes,points) on conflict do nothing;
 return new;
end $$;
revoke all on function public.record_discovery() from public,anon,authenticated;
create trigger discovery_match after update of round_done on public.game_rooms for each row execute function public.record_discovery();
create trigger discovery_daily after update of completed_at on public.game_daily_entries for each row execute function public.record_discovery();

create function public.game_discovery(p_event text default '') returns jsonb language sql stable security definer set search_path='' as $$
 select case when p_event='' then jsonb_build_object('total',coalesce(sum(bonus),0))
 else (select jsonb_build_object('sample',sample_size,'picks',picks,'bonus',bonus) from public.game_discoveries
 where user_id=auth.uid() and event_key=p_event) end from public.game_discoveries where user_id=auth.uid()
$$;
revoke all on function public.game_discovery(text) from public,anon;
grant execute on function public.game_discovery(text) to authenticated;
notify pgrst,'reload schema';
commit;
