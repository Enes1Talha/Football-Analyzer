// Isolated PostgreSQL engine; no network and no production data.
// Install test engine: npm install --prefix node_modules/.cache/game-tests @electric-sql/pglite
import { PGlite } from '../node_modules/.cache/game-tests/node_modules/@electric-sql/pglite/dist/index.js';
import { readFileSync, readdirSync } from 'node:fs';
import { players as latestPlayers, pairs, answersFor, normalizeName, searchPlayers, resolveClub } from '../football-analyzer-mobile/game/data.ts';
import assert from 'node:assert/strict';
const previousBatch=JSON.parse(readFileSync(new URL('./research-20261211/before.json',import.meta.url),'utf8'));
const currentPlayers=previousBatch.players;
const batchFive=JSON.parse(readFileSync(new URL('../football-analyzer-mobile/game/batch-five-players.json',import.meta.url),'utf8'));
const newIds=new Set(batchFive.filter(p=>p.id!=='research-tuncay-sanli-career4').map(p=>p.id));
const players=currentPlayers.filter(p=>!newIds.has(p.id)).map(p=>p.id==='research-tuncay-sanli-career4'?{...p,clubs:[]}:p);
const db = new PGlite();
await db.exec(`create role anon; create role authenticated; create schema auth;
create table auth.users(id uuid primary key);
-- Minimal fixture for the legacy CSV table, created outside the migration chain.
create table public.matches(id integer primary key, score integer);
insert into public.matches values(1,2);
grant all on public.matches to anon, authenticated;
create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema auth to authenticated,anon;
grant execute on function auth.uid() to authenticated,anon;`);
const migrations = new URL('../supabase/migrations/', import.meta.url);
for (const file of readdirSync(migrations).filter((name) => name.endsWith('.sql')).sort()) {
  if(file.slice(0,8)>='20261118') continue; // Exercise legacy rooms before upgrading in place below.
  await db.exec(readFileSync(new URL(file, migrations), 'utf8'));
}
for (const role of ['anon','authenticated']) {
 await db.exec(`set role ${role}`);
 assert.equal((await db.query('select score from public.matches where id=1')).rows[0].score,2);
 for (const sql of ['insert into public.matches values(2,0)', 'update public.matches set score=0 where id=1', 'delete from public.matches where id=1', 'truncate public.matches']) {
   await assert.rejects(db.exec(sql),/permission denied/);
 }
 await db.exec('reset role');
}
assert.equal((await db.query("select relrowsecurity from pg_class where oid='public.matches'::regclass")).rows[0].relrowsecurity,true);
const catalog = await db.query('select id,name,clubs from public.game_players where id <> $$wd-Q192974$$ order by id');
assert.equal((await db.query("select public.game_answer_key('Sørloth') as key")).rows[0].key,'sorloth');
assert.ok(answersFor(['Beşiktaş','Feyenoord']).some(p=>p.name==='Orkun Kökçü'));
assert.ok(answersFor(['Fenerbahçe','Juventus']).some(p=>p.id==='wd-Q109428'));
assert.ok(!answersFor(['Galatasaray','Inter']).some(p=>p.name==='Caner Erkin'));
assert.ok(players.find(p=>p.name==='Fernando Muslera').clubs.length===1);
const expansionPlayers=JSON.parse(readFileSync(new URL('../football-analyzer-mobile/game/batch-four-players.json',import.meta.url),'utf8'));
const expansionIds=new Set(expansionPlayers.filter(p=>p.id!=='wd-Q1354960').map(p=>p.id));
const expansionWords=new Set(JSON.parse(readFileSync(new URL('./research-20261119/anagram_batch_next.json',import.meta.url),'utf8')).accepted.map(w=>w.normalizedAnswer));
const legacyWords=new Map();
for(const f of readdirSync(migrations).filter(f=>/anagram.*\.sql$/.test(f)&&f<'202611280003').sort()) {
 const inserts=readFileSync(new URL(f,migrations),'utf8').match(/insert into public\.game_anagrams\b[^;]+;/g)?.join('\n')||'';
 for(const m of inserts.matchAll(/\('((?:''|[^'])*)','((?:''|[^'])*)','(easy|medium|hard)'\)/g)) {
  const word=m[1].replace(/''/g,"'");
  if(!legacyWords.has(word))legacyWords.set(word,{word,playerName:m[2].replace(/''/g,"'"),difficulty:m[3]});
 }
}
const practiceWords=Array.from(legacyWords.values());
assert.deepEqual((await db.query('select word,player_name,difficulty from public.game_anagrams order by word')).rows,
 practiceWords.filter(w=>!expansionWords.has(w.word)).map(({word,playerName,difficulty})=>({word,player_name:playerName,difficulty})).sort((a,b)=>a.word<b.word?-1:a.word>b.word?1:0));
assert.deepEqual(catalog.rows, players.filter(p=>!expansionIds.has(p.id)).map(({id,name,clubs}) => ({id,name,clubs:clubs.filter(c=>id!=='wd-Q1354960'||c!=='Trabzonspor')})).sort((a,b) => a.id.localeCompare(b.id)));
assert.equal(new Set(players.map(p => p.id)).size, players.length);
for (const pair of pairs) assert.ok(answersFor(pair).length > 0);
assert.equal(normalizeName('BEŞİKTAŞ'), normalizeName('besiktas'));
assert.equal(normalizeName('Burak Yılmaz'), normalizeName('burak yilmaz'));
assert.ok(answersFor(['Galatasaray','Fenerbahçe']).some(p=>p.id==='emre'));
assert.ok(searchPlayers('  YILMAZ   burak ').some(p=>p.id==='burak'));
assert.ok(searchPlayers('van-persie').some(p=>p.id==='van-persie'));
assert.equal(searchPlayers('a').length,0);
assert.equal(resolveClub('GS'),'Galatasaray'); assert.equal(resolveClub('man utd'),'Manchester United');
assert.equal(resolveClub('not a club'),undefined);
assert.ok(searchPlayers('CR7').some(p=>p.id==='cristiano'));
assert.ok(answersFor(['Barcelona','Paris Saint-Germain']).some(p=>p.id==='messi'));
assert.ok(answersFor(['Galatasaray','Beşiktaş']).some(p=>p.name==='Sergen Yalçın'));
assert.ok(answersFor(['Galatasaray','Real Madrid']).some(p=>p.name==='Gheorghe Hagi'));
const users=['00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003'];
for(const u of users) await db.query('insert into auth.users values($1)',[u]);
async function as(i) { await db.exec('reset role'); await db.query("select set_config('request.jwt.claim.sub',$1,false)",[users[i] || '']); await db.exec('set role authenticated'); }
async function rpc(action,code='',value='') { return (await db.query('select public.game_room($1,$2,$3) as data',[action,code,value])).rows[0].data; }
async function dash() { return (await db.query('select public.game_dashboard() as data')).rows[0].data; }
async function start(code) { await db.exec('reset role'); await db.query("update public.game_rooms set starts_at=now()-interval '1 second' where code=$1",[code]); await db.exec('set role authenticated'); }
for(let i=0;i<3;i++) { await as(i); await db.query('select public.game_set_username($1)',['player_'+i]); }
await as(2);
await assert.rejects(db.query("select public.game_set_username('PLAYER_0')"), /alınmış/);
await assert.rejects(db.query('select * from public.game_rooms'), /permission denied/);
await assert.rejects(db.query("update public.game_rooms set winner_id=$1",[users[2]]), /permission denied/);
await as(0); let room=await rpc('create'); const c=room.code;
await rpc('ready',c,'Manchester United');
await as(1); room=await rpc('join',c); assert.equal(room.opponentTeam,null); assert.equal(room.opponentReady,true);
await as(2); await assert.rejects(rpc('join',c), /dolu/); await assert.rejects(rpc('state',c), /dolu/);
await as(1); room=await rpc('ready',c,'Real Madrid'); assert.equal(room.remaining,3); assert.equal(room.opponentTeam,null);
await assert.rejects(rpc('answer',c,'beckham'), /Geri sayım/);
await start(c); room=await rpc('state',c); assert.equal(room.opponentTeam,'Manchester United');
assert.equal((await rpc('answer',c,'cech')).incorrect,true);
await assert.rejects(rpc('answer',c,'beckham'), /bir saniye/);
await as(0); room=await rpc('answer',c,'beckham'); assert.equal(room.won,true);
await as(1); room=await rpc('answer',c,'cristiano'); assert.equal(room.won,false); assert.equal(room.answer,'David Beckham');
for(let n=0;n<3;n++) await rpc('answer',c,'beckham');
let d=await dash(); assert.equal(d.profile.losses,1); assert.equal(d.profile.wins,0); assert.equal(d.history.length,1);
await as(0); d=await dash(); assert.equal(d.profile.wins,1); assert.equal(d.streak,1); assert.equal(d.rivals[0].wins,1);
// Same club and unsupported pair must never award wins.
const allClubs=[...new Set(players.flatMap(p=>p.clubs))];
const uncovered=allClubs.flatMap(a=>allClubs.filter(b=>a!==b&&!answersFor([a,b]).length).map(b=>[a,b]))[0];
assert.ok(uncovered,'Need an uncovered pair to test void behavior');
for(const pair of [['Arsenal','Arsenal'],uncovered]) {
 await as(0); const r=await rpc('create'); await rpc('ready',r.code,pair[0]);
 await as(1); await rpc('join',r.code); await rpc('ready',r.code,pair[1]); await start(r.code);
 assert.equal((await rpc('state',r.code)).status,'void');
}
// Early exit voids the match; surrender after countdown awards opponent once.
await as(0); room=await rpc('create'); await rpc('ready',room.code,'Chelsea');
await as(1); await rpc('join',room.code); await rpc('ready',room.code,'Arsenal');
assert.equal((await rpc('leave',room.code)).status,'void');
await as(0); room=await rpc('create'); await rpc('ready',room.code,'Chelsea');
await as(1); await rpc('join',room.code); await rpc('ready',room.code,'Arsenal'); await start(room.code);
await as(0); assert.equal((await rpc('leave',room.code)).won,false); await rpc('leave',room.code);
d=await dash(); assert.equal(d.profile.wins,1); assert.equal(d.profile.losses,1); assert.equal(d.streak,0); assert.equal(d.history.length,2);
await as(1); d=await dash(); assert.equal(d.profile.wins,1); assert.equal(d.profile.losses,1);
// Expired rooms cannot be joined by a new player.
await as(0); room=await rpc('create'); await db.exec('reset role');
await db.query("update public.game_rooms set created_at=now()-interval '25 hours' where code=$1",[room.code]);
await as(1); await assert.rejects(rpc('join',room.code), /dolu/);
await as(0); assert.equal((await rpc('state',room.code)).status,'void');
// A new Turkish-club answer is accepted by the same authoritative scoring path.
await as(0); room=await rpc('create'); await rpc('ready',room.code,'Galatasaray');
await as(1); await rpc('join',room.code); await rpc('ready',room.code,'Fenerbahçe'); await start(room.code);
room=await rpc('answer',room.code,'emre'); assert.equal(room.won,true); assert.equal(room.answer,'Emre Belözoğlu');
// Profile changes are scoped to the authenticated account; scores stay derived.
await as(0);
const beforeProfile = await dash();
const updateProfile = (name, display='', bio='', avatar='') => db.query('select public.game_update_profile($1,$2,$3,$4) as data',[name,display,bio,avatar]);
await assert.rejects(updateProfile('player_1'), /başka biri/);
await assert.rejects(updateProfile('bad name'), /3–20/);
await assert.rejects(updateProfile('player_0','x'.repeat(41)), /40/);
await assert.rejects(updateProfile('player_0','','x'.repeat(161)), /160/);
await assert.rejects(updateProfile('player_0','','','https://example.com/track'), /Fotoğraf/);
await assert.rejects(updateProfile('player_0','','','data:image/svg+xml;base64,abc'), /Fotoğraf/);
await assert.rejects(updateProfile('player_0','','','data:image/jpeg;base64,'+'A'.repeat(180000)), /Fotoğraf/);
await updateProfile('renamed_player','  Vito  ',' Football fan ','data:image/jpeg;base64,/9j/2Q==');
const ownDetails=(await db.query('select public.game_profile() as data')).rows[0].data;
assert.equal(ownDetails.display_name,'Vito'); assert.equal(ownDetails.bio,'Football fan');
assert.equal(ownDetails.username,'renamed_player'); assert.ok(ownDetails.avatar.startsWith('data:image/jpeg;'));
const afterProfile=await dash(); assert.equal(afterProfile.profile.wins,beforeProfile.profile.wins); assert.equal(afterProfile.profile.losses,beforeProfile.profile.losses); assert.equal(afterProfile.history.length,beforeProfile.history.length);
await as(1); assert.equal((await db.query('select public.game_profile() as data')).rows[0].data.username,'player_1');
await assert.rejects(db.query("update public.game_profiles set avatar=''"),/permission denied/);
await as(0); await updateProfile('renamed_player'); assert.equal((await db.query('select public.game_profile() as data')).rows[0].data.avatar,'');
await db.exec('reset role; set role anon'); await assert.rejects(db.query('select public.game_profile()'),/permission denied/);
await assert.rejects(updateProfile('attacker'),/permission denied/);
await assert.rejects(db.query('select public.game_dashboard()'),/permission denied/);
await as(-1); await assert.rejects(rpc('create'),/giriş/);
await as(0);
await assert.rejects(db.query("select public.game_club_room('create','','')"),/permission denied/);
await assert.rejects(db.query('select * from public.game_anagrams'),/permission denied/);
await assert.rejects(rpc('create_anagram','','invalid'),/zorluk/);
for (const [difficulty, seconds] of [['easy',5],['medium',10],['hard',20]]) {
 await as(0); const a=await rpc('create_anagram','',difficulty); assert.equal(a.gameKind,'anagram');
 await rpc('ready',a.code); assert.equal((await rpc('state',a.code)).puzzle,null);
 await as(2); await assert.rejects(rpc('answer',a.code,'x'),/dolu/);
 await as(1); await rpc('join',a.code); const ready=await rpc('ready',a.code);
 assert.equal(ready.puzzle,null); assert.equal(ready.answer,null); assert.equal(ready.endsAt-ready.startsAt,seconds*1000);
 await assert.rejects(rpc('answer',a.code,'x'),/Geri sayım/);
 await db.exec('reset role');
 const secret=(await db.query('select solution,puzzle from public.game_rooms where code=$1',[a.code])).rows[0];
 const key=(await db.query('select public.game_answer_key($1) as key',[secret.solution])).rows[0].key;
 assert.deepEqual(secret.puzzle.toLowerCase().split('').sort(),key.split('').sort()); assert.notEqual(secret.puzzle,key.toUpperCase());
 await as(0); await start(a.code); const viewA=await rpc('state',a.code);
 await as(1); const viewB=await rpc('state',a.code); assert.equal(viewA.puzzle,viewB.puzzle); assert.equal(viewB.answer,null);
 assert.equal((await rpc('answer',a.code,'not the answer')).incorrect,true);
 await assert.rejects(rpc('answer',a.code,secret.solution),/kısa bir süre/);
 await as(0); const winner=await rpc('answer',a.code,secret.solution.toLowerCase()); assert.equal(winner.won,true);
 await as(1); assert.equal((await rpc('answer',a.code,secret.solution)).won,false);
 await rpc('answer',a.code,secret.solution);
}
await as(0); assert.equal((await dash()).byGame.find(g=>g.kind==='anagram').wins,3);
const timeout=await rpc('create_anagram','','easy'); await rpc('ready',timeout.code);
await as(1); await rpc('join',timeout.code); await rpc('ready',timeout.code);
await db.exec('reset role'); await db.query("update public.game_rooms set starts_at=now()-interval '10 seconds',ends_at=now()-interval '1 second' where code=$1",[timeout.code]);
await as(0); const expired=await rpc('answer',timeout.code,'MESSI'); assert.equal(expired.status,'void'); assert.ok(expired.answer); assert.equal((await dash()).byGame.find(g=>g.kind==='anagram').wins,3);
const again=await rpc('rematch',timeout.code); assert.notEqual(again.code,timeout.code); assert.equal(again.status,'waiting'); assert.equal(again.ready,false);
await as(1); assert.equal((await rpc('rematch',timeout.code)).code,again.code);
assert.equal((await rpc('leave',again.code)).status,'void');
const surrender=await rpc('rematch',again.code); await rpc('ready',surrender.code);
await as(0); await rpc('ready',surrender.code); await start(surrender.code);
assert.equal((await rpc('leave',surrender.code)).won,false);
await as(2); await assert.rejects(rpc('rematch',surrender.code),/dolu/);
await db.exec('reset role');
assert.equal((await db.query("select public.game_answer_key('İBRAHİMOVİĆ') as key")).rows[0].key,'ibrahimovic');
assert.equal((await db.query("select public.game_answer_key('Ribéry') as key")).rows[0].key,'ribery');
assert.equal((await db.query('select count(*)::int as missing from public.game_anagrams a where not exists(select 1 from public.game_players p where p.name=a.player_name)')).rows[0].missing,0);
console.log('PASS: club game, profiles, anagram secrecy, shared puzzle, 5/10/20 second deadlines, answer cooldown, single winner, timeout, aliases, stats and access isolation.');
// Career rounds must hide the solution AND all future stages until their deadline.
await as(0); await assert.rejects(db.query('select * from public.game_careers'),/permission denied/);
const career=await rpc('create_career');assert.equal(career.gameKind,'career');
assert.deepEqual(career.career,[]);await rpc('ready',career.code);
await as(2);await assert.rejects(rpc('state',career.code),/dolu/);
await as(1);await rpc('join',career.code);const cr=await rpc('ready',career.code);
assert.deepEqual(cr.career,[]);assert.equal(cr.answer,null);assert.equal(cr.careerSource,null);
await assert.rejects(rpc('answer',career.code,'Sneijder'),/Geri sayım/);
await db.exec('reset role');
const secretCareer=(await db.query('select career_data from public.game_rooms where code=$1',[career.code])).rows[0].career_data;
assert.equal(cr.endsAt-cr.startsAt,((secretCareer.stages.length-2)*8+20)*1000);
await db.query("update public.game_rooms set starts_at=clock_timestamp()-interval '1 second' where code=$1",[career.code]);
await as(0);const firstCareer=await rpc('state',career.code);assert.equal(firstCareer.career.length,2);assert.equal(firstCareer.answer,null);assert.ok(!('aliases' in firstCareer));assert.ok(!('career_data' in firstCareer));
await as(1);assert.deepEqual((await rpc('state',career.code)).career,firstCareer.career);
await db.exec('reset role');await db.query("update public.game_rooms set starts_at=clock_timestamp()-interval '9 seconds' where code=$1",[career.code]);
await as(0);assert.equal((await rpc('state',career.code)).career.length,3);
await as(1);assert.equal((await rpc('answer',career.code,'not a player')).incorrect,true);
await assert.rejects(rpc('answer',career.code,secretCareer.playerName),/kısa bir süre/);
await as(0);const careerWin=await rpc('answer',career.code,secretCareer.aliases[0]);assert.equal(careerWin.won,true);assert.equal(careerWin.answer,secretCareer.playerName);assert.deepEqual(careerWin.career,secretCareer.stages);assert.equal(careerWin.careerSource,secretCareer.source);
await as(1);assert.equal((await rpc('answer',career.code,secretCareer.playerName)).won,false);
await as(0);assert.equal((await dash()).byGame.find(g=>g.kind==='career').wins,1);
const careerNext=await rpc('rematch',career.code);assert.equal(careerNext.gameKind,'career');assert.equal(careerNext.ready,false);assert.deepEqual(careerNext.career,[]);
await as(1);assert.equal((await rpc('rematch',career.code)).code,careerNext.code);await rpc('ready',careerNext.code);
await as(0);await rpc('ready',careerNext.code);
await db.exec('reset role');await db.query("update public.game_rooms set starts_at=clock_timestamp()-interval '10 minutes',ends_at=clock_timestamp()-interval '1 second' where code=$1",[careerNext.code]);
await as(0);const careerExpired=await rpc('answer',careerNext.code,'x');assert.equal(careerExpired.status,'void');assert.ok(careerExpired.answer);assert.equal(careerExpired.career.length,careerExpired.totalClues);assert.equal((await dash()).byGame.find(g=>g.kind==='career').wins,1);
await db.exec('reset role');
const careerFixture=previousBatch.routes.filter(p=>p.reviewedAt!=='2026-11-28');
await db.exec(readFileSync(new URL('202611180004_career_emre_answer.sql',migrations),'utf8'));
assert.deepEqual((await db.query('select data from public.game_careers where id <> $$wd-Q192974$$ order by id')).rows.map(r=>r.data),careerFixture.filter(t=>t.reviewedAt!=='2026-11-19').sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0));
console.log('PASS: career shared clues, countdown secrecy, reveal progression, early/late answers, single score, rematch isolation and full route reveal.');
await db.exec(readFileSync(new URL('202611180001_career_match_scoring.sql',migrations),'utf8'));
await db.exec(readFileSync(new URL('202611180002_career_fixed_point_steps.sql',migrations),'utf8'));
await db.exec(readFileSync(new URL('202611180003_career_zero_point_reveal.sql',migrations),'utf8'));
await db.exec(readFileSync(new URL('202611180005_career_player_selection.sql',migrations),'utf8'));
for(let total=3;total<=15;total++) {
 let previous=101;
 for(let revealed=2;revealed<=total;revealed++) {
  const actual=(await db.query('select public.career_points($1,$2) as points',[total,revealed])).rows[0].points;
  const expected=revealed===total?0:Math.max(0,100-20*(revealed-2));
  assert.equal(actual,expected);assert.ok(actual<=previous);previous=actual;
 }
 assert.equal(previous,0);
}
await as(0);
await assert.rejects(db.query("select public.game_room_before_match('state',$1,'')",[career.code]),/permission denied/);
assert.equal((await rpc('state',career.code)).status,'finished'); // Existing games survive the upgrade.
const baseCareerWins=(await dash()).byGame.find(g=>g.kind==='career').wins;
const match=await rpc('create_career_match');assert.equal(match.myScore,0);assert.equal(match.careerMatch,true);
await as(2);await assert.rejects(rpc('state',match.code),/dolu/);
await as(1);await rpc('join',match.code);
let round=0;
async function nextCareerRound(code) {
 await as(0);await rpc('career_ready',code,String(round));
 await as(1);const next=await rpc('career_ready',code,String(round));round++;
 assert.equal(next.round,round);assert.deepEqual(next.career,[]);assert.equal(next.answer,null);
 await assert.rejects(rpc('career_answer',code,JSON.stringify({round,answer:'x'})),/Geri sayım/);
 await db.exec('reset role');const secret=(await db.query('select career_data from public.game_rooms where code=$1',[code])).rows[0].career_data;
 await start(code);return secret;
}
let trail=await nextCareerRound(match.code);
await as(0);assert.equal((await rpc('state',match.code)).roundPoints,100);
await assert.rejects(rpc('career_answer',match.code,JSON.stringify({round:0,answer:trail.playerName})),/önceki tura/);
assert.equal((await rpc('career_answer',match.code,JSON.stringify({round,answer:'wrong'}))).incorrect,true);
await assert.rejects(rpc('career_answer',match.code,JSON.stringify({round,answer:trail.playerName})),/kısa bir süre/);
await db.exec('reset role');await db.query('update public.game_rooms set host_attempt=null where code=$1',[match.code]);
await as(0);let scored=await rpc('career_answer',match.code,JSON.stringify({round,answer:trail.playerName,points:99999}));
assert.equal(scored.myScore,100);assert.equal(scored.status,'playing');assert.equal(scored.roundDone,true);assert.deepEqual(scored.career,trail.stages);
assert.equal((await dash()).byGame.find(g=>g.kind==='career').wins,baseCareerWins);
await as(1);const duplicate=await rpc('career_answer',match.code,JSON.stringify({round,answer:trail.playerName}));assert.equal(duplicate.myScore,0);assert.equal(duplicate.opponentScore,100);
const previousId=trail.id;trail=await nextCareerRound(match.code);assert.notEqual(trail.id,previousId);
await db.exec('reset role');await db.query("update public.game_rooms set starts_at=clock_timestamp()-make_interval(secs=>$2), ends_at=clock_timestamp()+interval '20 seconds' where code=$1",[match.code,(trail.stages.length-2)*8+1]);
const guestPoints=0;
await as(1);assert.equal((await rpc('state',match.code)).roundPoints,guestPoints);
scored=await rpc('career_answer',match.code,JSON.stringify({round,answer:trail.aliases[0]}));assert.equal(scored.myScore,guestPoints);assert.equal(scored.opponentScore,100);
assert.equal(scored.roundDone,true);assert.equal(scored.roundWon,true);assert.equal(scored.status,'playing');assert.equal(scored.lastRoundPoints,0);
assert.equal((await rpc('career_answer',match.code,JSON.stringify({round,answer:trail.playerName}))).myScore,0);
trail=await nextCareerRound(match.code);
await db.exec('reset role');await db.query("update public.game_rooms set ends_at=clock_timestamp()-interval '1 second' where code=$1",[match.code]);
await as(0);const timed=await rpc('career_answer',match.code,JSON.stringify({round,answer:trail.playerName}));assert.equal(timed.roundDone,true);assert.equal(timed.status,'playing');assert.equal(timed.lastRoundPoints,0);assert.equal(timed.myScore,100);
for(let score=200;score<=300;score+=100){trail=await nextCareerRound(match.code);await as(0);scored=await rpc('career_answer',match.code,JSON.stringify({round,answer:trail.playerName}));assert.equal(scored.myScore,score);}
assert.equal(scored.status,'finished');assert.equal(scored.won,true);assert.equal(scored.opponentScore,guestPoints);
await rpc('career_answer',match.code,JSON.stringify({round,answer:trail.playerName}));
let dashboard=await dash();assert.equal(dashboard.byGame.find(g=>g.kind==='career').wins,baseCareerWins+1);
assert.equal(dashboard.rivalsByGame.find(g=>g.kind==='career'&&g.opponent_id===users[1]).wins,baseCareerWins+1);
assert.ok(dashboard.rivalsByGame.some(g=>g.kind==='anagram'));assert.ok(dashboard.rivalsByGame.some(g=>g.kind==='clubs'));
const newMatch=await rpc('rematch',match.code);assert.equal(newMatch.myScore,0);assert.equal(newMatch.opponentScore,0);assert.equal(newMatch.round,0);
await as(1);assert.equal((await rpc('rematch',match.code)).code,newMatch.code);
round=0;trail=await nextCareerRound(newMatch.code);
await as(0);await rpc('career_answer',newMatch.code,JSON.stringify({round,answer:trail.playerName}));
assert.equal((await rpc('leave',newMatch.code)).won,false); // Leaving between rounds is still a match loss.
await as(1);assert.equal((await rpc('state',newMatch.code)).won,true);
await as(0);const canceled=await rpc('create_career_match');assert.equal((await rpc('leave',canceled.code)).status,'void');
await db.exec('reset role');
console.log('PASS: 100–0 scoring, full reveal zeroes short routes, zero-point answer completes round without awarding score, 300-point match, timeout continuation, single match result and isolated friend records.');
await as(0);const emreRoom=await rpc('create_career_match');
await as(1);await rpc('join',emreRoom.code);round=0;await nextCareerRound(emreRoom.code);
await db.exec('reset role');
await db.query("update public.game_rooms set career_data=(select data from public.game_careers where id='emre'),solution='Emre Belözoğlu' where code=$1",[emreRoom.code]);
await as(0);assert.equal((await rpc('career_answer',emreRoom.code,JSON.stringify({round,answer:'Emre'}))).incorrect,true);
assert.equal((await rpc('state',emreRoom.code)).myScore,0);
await as(1);const fullEmre=await rpc('career_answer',emreRoom.code,JSON.stringify({round,answer:'emre belozoglu'}));
assert.equal(fullEmre.roundDone,true);assert.equal(fullEmre.myScore,100);
await db.exec('reset role');
console.log('PASS: ambiguous Emre rejected in career RPC; full name accepted without Turkish accents.');
await nextCareerRound(emreRoom.code);
await db.exec('reset role');
await db.query("update public.game_rooms set career_data=(select data from public.game_careers where id='emre'),solution='Emre Belözoğlu',starts_at=clock_timestamp()+interval '3 seconds' where code=$1",[emreRoom.code]);
await as(0);await assert.rejects(rpc('career_pick',emreRoom.code,JSON.stringify({round,playerId:'emre'})),/Geri sayım/);
await start(emreRoom.code);
await as(2);await assert.rejects(rpc('career_pick',emreRoom.code,JSON.stringify({round,playerId:'emre'})),/sana ait/);
await as(0);await assert.rejects(db.query("select public.game_room_before_pick('state',$1,'')",[emreRoom.code]),/permission denied/);
await assert.rejects(rpc('career_pick',emreRoom.code,JSON.stringify({round,playerId:'invented-player'})),/Listeden/);
await assert.rejects(rpc('career_pick',emreRoom.code,JSON.stringify({round:round-1,playerId:'emre'})),/önceki tura/);
const beforePick=(await rpc('state',emreRoom.code)).myScore;
assert.equal((await rpc('career_pick',emreRoom.code,JSON.stringify({round,playerId:'sneijder',answer:'Emre Belözoğlu',points:1000}))).incorrect,true);
assert.equal((await rpc('state',emreRoom.code)).myScore,beforePick);
await as(1);const picked=await rpc('career_pick',emreRoom.code,JSON.stringify({round,playerId:'emre'}));assert.equal(picked.roundDone,true);assert.equal(picked.lastRoundPoints,100);
assert.equal((await rpc('career_pick',emreRoom.code,JSON.stringify({round,playerId:'emre'}))).myScore,picked.myScore);
console.log('PASS: selected player identity, invalid/forged choices, countdown, stale rounds, membership and duplicate pick protection.');
await db.exec('reset role');
await db.exec(readFileSync(new URL('202611180006_daily_groups_rematch.sql',migrations),'utf8'));
async function daily(action='state',day='',player=''){return (await db.query('select public.game_daily($1,$2,$3) as data',[action,day,player])).rows[0].data;}
async function group(action='list',code='',value='',kind='daily',previous=false){return (await db.query('select public.game_group($1,$2,$3,$4,$5) as data',[action,code,value,kind,previous])).rows[0].data;}
await as(0);
for(const table of ['game_daily_questions','game_daily_entries','game_groups','game_group_members'])await assert.rejects(db.query('select * from public.'+table),/permission denied/);
const league=await group('create','','Test Friends');assert.equal(league.board.length,1);
await as(2);await assert.rejects(group('board',league.code),/üyesi/);assert.equal((await group()).groups.length,0);
await as(1);assert.equal((await group('join',league.code)).board.length,2);assert.equal((await group('join',league.code)).board.length,2);
await as(0);const today=await daily();assert.equal(today.started,false);assert.deepEqual(today.teams,[]);assert.deepEqual(today.answers,[]);
await assert.rejects(daily('start','2000-01-01'),/Yeni gün/);
const started=await daily('start',today.day);assert.equal(started.started,true);assert.equal(started.teams.length,2);assert.deepEqual(started.answers,[]);
await as(1);assert.deepEqual((await daily('start',today.day)).teams,started.teams);
await db.exec('reset role');const question=(await db.query('select * from public.game_daily_questions where day=$1',[today.day])).rows[0];
const wrongPlayer=players.find(p=>!question.answer_ids.includes(p.id)).id;
await as(0);await assert.rejects(daily('answer',today.day,'not-an-id'),/Listeden/);assert.equal((await daily()).completed,false);
const dailyWin=await daily('answer',today.day,question.answer_ids[0]);assert.equal(dailyWin.points,100);assert.equal(dailyWin.completed,true);assert.equal(dailyWin.streak,1);
assert.equal((await daily('answer',today.day,wrongPlayer)).points,100);assert.equal((await daily('pass',today.day)).points,100);assert.equal((await daily('start',today.day)).points,100);
await as(1);const dailyLoss=await daily('answer',today.day,wrongPlayer);assert.equal(dailyLoss.points,0);assert.equal((await daily('answer',today.day,question.answer_ids[0])).points,0);
await as(0);let standings=await group('board',league.code);assert.equal(standings.board[0].id,users[0]);assert.equal(standings.board[0].points,100);
assert.equal((await group('board',league.code,'','daily',true)).board[0].points,0);
await as(2);await assert.rejects(daily('answer',today.day,question.answer_ids[0]),/Önce günlük/);await daily('start',today.day);assert.equal((await daily('pass',today.day)).points,0);
await db.exec('reset role');
await db.query("insert into public.game_daily_questions select day-1,team_a,team_b,answer_ids,answers from public.game_daily_questions where day=$1",[today.day]);
await db.query("insert into public.game_daily_entries(user_id,day,completed_at,points) values($1,$2::date-1,clock_timestamp()-interval '1 day',0)",[users[0],today.day]);
await as(0);assert.equal((await daily()).streak,2);
// Seed completed group matches in the current week, separate from the existing history.
await db.exec('reset role');
await db.query("update public.game_group_members set joined_at=(date_trunc('week',clock_timestamp() at time zone 'Europe/Istanbul')-interval '1 day') at time zone 'Europe/Istanbul' where group_code=$1",[league.code]);
for(let n=0;n<7;n++)await db.query("insert into public.game_rooms(code,host_id,guest_id,game_kind,status,winner_id,created_at,finished_at) values($1,$2,$3,'clubs','finished',$4,clock_timestamp(),clock_timestamp()+make_interval(secs=>$5))",['LEAGUE'+n,users[0],users[1],n===6?users[1]:users[0],n]);
// Earlier tests used this same pair; isolate their fixtures from this week's group standings.
await db.query("update public.game_rooms set created_at='2000-01-01',finished_at='2000-01-01' where code not like 'LEAGUE%' and status='finished'");
await as(0);standings=await group('board',league.code,'','clubs');assert.equal(standings.board[0].points,15);assert.equal(standings.board[0].wins,5);assert.equal(standings.board[1].losses,5);
assert.ok((await group('board',league.code,'','anagram')).board.every(p=>p.points===0));
assert.ok((await group('board',league.code,'','clubs',true)).board.every(p=>p.points===0));
const clubRematch=await rpc('rematch','LEAGUE0');assert.equal(clubRematch.status,'waiting');assert.equal(clubRematch.team,null);
await as(1);assert.equal((await rpc('rematch','LEAGUE0')).code,clubRematch.code);
await as(2);await assert.rejects(rpc('rematch','LEAGUE0'),/sana ait/);
await db.exec('reset role');await db.exec('set role anon');await assert.rejects(db.query('select public.game_daily()'),/permission denied/);await assert.rejects(db.query('select public.game_group()'),/permission denied/);
console.log('PASS: common daily question, answer secrecy, one result per account/day, rollover guard, participation streak, private groups, weekly scope, per-game separation, five-match cap and shared club rematch.');
await db.exec('reset role');
{
await db.exec(readFileSync(new URL('202611180007_more_less.sql',migrations),'utf8'));
assert.equal((await db.query('select count(*)::int as n from public.game_more_less_questions')).rows[0].n,20);
await as(0);
await assert.rejects(db.query('select * from public.game_more_less_questions'),/permission denied/);
await assert.rejects(db.query("select public.game_room_before_more_less('state','','')"),/permission denied/);
// Previous tests intentionally left open rooms. Close those before testing room limits.
await db.exec('reset role');await db.exec("update public.game_rooms set status='void' where status in ('waiting','playing')");
await as(0);let ml=await rpc('create_more_less');assert.equal(ml.gameKind,'more_less');assert.equal(ml.question,null);
await as(1);await rpc('join',ml.code);await rpc('ready',ml.code);
await as(0);ml=await rpc('ready',ml.code);assert.equal(ml.question,null);
await assert.rejects(rpc('more_less_answer',ml.code,'A'),/Geri sayımı/);
await as(2);await assert.rejects(rpc('state',ml.code),/sana ait/);
await as(0);await start(ml.code);ml=await rpc('state',ml.code);
assert.ok(ml.question.playerA);assert.equal(ml.question.valueA,undefined);assert.equal(ml.question.correctAnswer,undefined);assert.equal(ml.question.source,undefined);
await assert.rejects(rpc('more_less_answer',ml.code,'forged'),/seç/);
await db.exec('reset role');const mlq=(await db.query('select comparison_data from public.game_rooms where code=$1',[ml.code])).rows[0].comparison_data;
const wrong=mlq.correctAnswer==='A'?'B':'A';
await as(0);let locked=await rpc('more_less_answer',ml.code,mlq.correctAnswer);assert.equal(locked.status,'playing');assert.equal(locked.question.valueA,undefined);
assert.equal((await rpc('more_less_answer',ml.code,wrong)).myChoice,mlq.correctAnswer);
await as(1);locked=await rpc('state',ml.code);assert.equal(locked.opponentAnswered,true);assert.equal(locked.opponentChoice,null);
let result=await rpc('more_less_answer',ml.code,wrong);assert.equal(result.status,'finished');assert.equal(result.won,false);assert.equal(result.question.valueA,mlq.valueA);
assert.equal((await rpc('more_less_answer',ml.code,mlq.correctAnswer)).won,false);
await as(0);assert.equal((await dash()).byGame.find(g=>g.kind==='more_less').wins,1);
assert.equal((await group('board',league.code,'','more_less')).board.find(p=>p.id===users[0]).points,3);
let repeat=await rpc('rematch',ml.code);await as(1);assert.equal((await rpc('rematch',ml.code)).code,repeat.code);
await rpc('ready',repeat.code);await as(0);await rpc('ready',repeat.code);await start(repeat.code);
let next=await rpc('state',repeat.code);assert.notEqual(next.question.id,mlq.id);
await rpc('more_less_answer',repeat.code,'equal');await as(1);result=await rpc('more_less_answer',repeat.code,'equal');assert.equal(result.status,'void');assert.equal(result.won,null);assert.equal((await dash()).history.find(item=>item.code===repeat.code).won,null);
await as(0);const timeout=await rpc('rematch',repeat.code);await rpc('ready',timeout.code);await as(1);await rpc('ready',timeout.code);
await db.exec('reset role');await db.query("update public.game_rooms set starts_at=clock_timestamp()-interval '30 seconds',ends_at=clock_timestamp()-interval '1 second' where code=$1",[timeout.code]);
await as(1);result=await rpc('more_less_answer',timeout.code,'A');assert.equal(result.status,'void');assert.equal(result.myChoice,null);
await as(0);const quit=await rpc('rematch',timeout.code);await rpc('ready',quit.code);await as(1);await rpc('ready',quit.code);await start(quit.code);assert.equal((await rpc('leave',quit.code)).won,false);
await as(0);const unopened=await rpc('create_more_less');assert.equal((await rpc('leave',unopened.code)).status,'void');
await db.exec('reset role');await db.exec('set role anon');await assert.rejects(db.query("select public.game_room('create_more_less','','')"),/permission denied/);
console.log('PASS: more-less hidden answers, simultaneous start, immutable choices, membership, winner/draw/timeout, forfeit, rematch, separate stats and weekly group scores.');
}
await db.exec('reset role');
await db.exec(readFileSync(new URL('202611190001_research_expansion_anagrams.sql',migrations),'utf8'));
assert.deepEqual((await db.query('select id,name,clubs from public.game_players where id <> $$wd-Q192974$$ order by id')).rows,players.map(({id,name,clubs})=>({id,name,clubs:[...clubs]})).sort((a,b)=>a.id.localeCompare(b.id)));
assert.deepEqual((await db.query('select word,player_name,difficulty from public.game_anagrams order by word')).rows,practiceWords.map(({word,playerName,difficulty})=>({word,player_name:playerName,difficulty})).sort((a,b)=>a.word<b.word?-1:a.word>b.word?1:0));
assert.deepEqual((await db.query('select data from public.game_careers where id <> $$wd-Q192974$$ order by id')).rows.map(r=>r.data),careerFixture.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0));
const comparisonFixture=previousBatch.questions.filter(p=>p.reviewedAt!=='2026-11-28');
assert.deepEqual((await db.query('select data from public.game_more_less_questions where data->>$$playerA$$ <> $$Hakan Şükür$$ and data->>$$playerB$$ <> $$Hakan Şükür$$ order by id')).rows.map(r=>r.data),comparisonFixture.sort((a,b)=>a.id.localeCompare(b.id)));
assert.equal(players.length,542);assert.equal(practiceWords.length,264);assert.equal(careerFixture.length,33);assert.equal(comparisonFixture.length,155);
assert.ok(answersFor(['Liverpool','Trabzonspor']).some(p=>p.id==='wd-Q1354960'));
for(const route of careerFixture)assert.ok(searchPlayers(route.playerName).some(p=>p.id===route.id));
console.log('PASS: expanded server/client catalogs match: 542 players, 264 legacy anagrams, 33 career trails, 155 comparison questions; all career identities selectable.');
await db.exec(readFileSync(new URL('202611280001_anagram_full_names.sql',migrations),'utf8'));
await db.exec(readFileSync(new URL('202611280002_remove_excluded_player.sql',migrations),'utf8'));
assert.equal((await db.query('select id from public.game_players where id = $$wd-Q192974$$')).rows.length,0);
const addedWords=new Set(JSON.parse(readFileSync(new URL('./research-20261128/anagram_batch_next.json',import.meta.url),'utf8')).accepted.map(p=>p.word));
const currentWords=previousBatch.words.filter(p=>!addedWords.has(p.word));
assert.deepEqual((await db.query('select word,player_name,difficulty from public.game_anagrams order by word')).rows,currentWords.map(({word,playerName,difficulty})=>({word,player_name:playerName,difficulty})).sort((a,b)=>a.word<b.word?-1:a.word>b.word?1:0));
assert.equal((await db.query("select word from public.game_anagrams where player_name='Selçuk İnan'")).rows[0].word,'SELCUK INAN');
console.log('PASS: full-name migration matches practice catalog; Selçuk İnan is no longer INAN.');
await db.exec(readFileSync(new URL('202611280003_research_expansion_anagrams.sql',migrations),'utf8'));
// Reapplying the catalog migration must not duplicate rows or touch results.
await db.exec(readFileSync(new URL('202611280003_research_expansion_anagrams.sql',migrations),'utf8'));
assert.deepEqual((await db.query('select id,name,clubs from public.game_players order by id')).rows,currentPlayers.map(({id,name,clubs})=>({id,name,clubs:[...clubs]})).sort((a,b)=>a.id.localeCompare(b.id)));
for(const [table,file] of [['game_careers','career-trails'],['game_more_less_questions','more-less-questions']]){
 const rows=(file==='career-trails'?previousBatch.routes:previousBatch.questions);
 assert.deepEqual((await db.query('select data from public.'+table+' order by id')).rows.map(r=>r.data),rows.sort((a,b)=>a.id.localeCompare(b.id)));
 if(table==='game_careers')for(const r of rows)assert.ok(searchPlayers(r.playerName).some(p=>p.id===r.id),r.playerName);
}
const allWords=previousBatch.words;
assert.deepEqual((await db.query('select word,player_name,difficulty from public.game_anagrams order by word')).rows,allWords.map(({word,playerName,difficulty})=>({word,player_name:playerName,difficulty})).sort((a,b)=>a.word<b.word?-1:a.word>b.word?1:0));
assert.equal(currentPlayers.length,591);assert.equal(allWords.length,323);
assert.ok(!currentPlayers.some(p=>p.id==='wd-Q192974'));
console.log('PASS: 591 players, 323 anagrams, 52 careers, 215 questions; server/client parity, selectable identities, idempotence and exclusions.');
await db.exec(readFileSync(new URL('202611280004_room_sessions_club_series.sql',migrations),'utf8'));
await db.exec(readFileSync(new URL('202611290001_room_countdown_timestamp.sql',migrations),'utf8'));
await db.exec('reset role');await db.exec("update public.game_rooms set status='void' where status in ('waiting','playing')");
const session=async(action,room,value='')=>(await db.query('select public.game_session($1,$2,$3,$4,$5) as x',[action,room?.code||'',value,room?.matchId||'',room?.clubsMatch?room.round:null])).rows[0].x;
await as(0);let series=await session('create');const stable=series.code;
await as(1);series=await session('join',series);assert.equal(series.clubsMatch,true);
await as(2);await assert.rejects(session('state',series),/sana ait/);
await as(0);const winsBefore=(await dash()).profile.wins;
for(let round=1;round<=3;round++){
 await as(0);series=await session('ready',series,'Chelsea');assert.equal(series.opponentTeam,null);
 await as(1);series=await session('ready',series,'Arsenal');assert.ok(series.remaining>0);assert.equal(series.opponentTeam,null);
 assert.equal(series.startsAt-series.serverMs,3000);
 const deadline=series.startsAt;
 await as(0);const peerClock=await session('state',series);assert.equal(peerClock.startsAt,deadline);assert.equal(peerClock.opponentTeam,null);
 await as(1);
 await assert.rejects(session('answer',series,'cech'),/Geri/);
 await db.exec('reset role');await db.query("update public.game_rooms set starts_at=clock_timestamp()-interval '1 second' where code=$1",[series.matchId]);
 await as(round===2?1:0);series=await session('answer',series,'cech');assert.equal(series.round,round);assert.equal(series.roundDone,true);
 const scores=[series.myScore,series.opponentScore];await session('answer',series,'cech');assert.deepEqual([(await session('state',series)).myScore,(await session('state',series)).opponentScore],scores);
 await as(0);assert.equal((await dash()).profile.wins,winsBefore+(round===3?1:0));
 if(round<3){
  const old=series;series=await session('next_round',series,String(round));assert.equal(series.round,round);
  await as(1);series=await session('next_round',series,String(round));assert.equal(series.round,round+1);assert.equal(series.team,null);assert.equal(series.opponentTeam,null);assert.equal(series.status,'waiting');
  await assert.rejects(session('answer',old,'cech'),/Tur değişti/);
 }
}
await as(0);series=await session('state',series);assert.equal(series.status,'finished');assert.equal(series.myScore,2);assert.equal(series.opponentScore,1);
const completed=series.matchId;
series=await session('rematch',series);assert.equal(series.proposal.mine,true);await assert.rejects(session('accept_game',series,series.proposal.id),/Rakibinin/);
await as(1);let proposal=await session('state',series);assert.equal(proposal.proposal.mine,false);
series=await session('accept_game',proposal,proposal.proposal.id);assert.equal(series.code,stable);assert.notEqual(series.matchId,completed);assert.equal(series.myScore,0);assert.equal(series.round,1);
await assert.rejects(session('accept_game',proposal,proposal.proposal.id),/Maç değişti/);
// Rejected and accepted switches from the pre-match lobby keep both players and the public code.
await as(0);series=await session('propose_game',series,'anagram:hard');await as(1);series=await session('cancel_game',series,series.proposal.id);assert.equal(series.proposal,null);
for(const kind of ['anagram','career','more_less','clubs']){
 await as(0);series=await session('propose_game',series,kind+':hard');const stale=series;
 await as(1);series=await session('accept_game',series,series.proposal.id);
 assert.equal(series.code,stable);assert.equal(series.gameKind,kind);assert.ok(series.opponent);assert.equal(series.host,false);assert.equal(series.status,'waiting');
 if(kind==='anagram')assert.equal(series.difficulty,'hard');
 await as(0);series=await session('state',series);assert.equal(series.host,true);assert.ok(series.opponent);
 await assert.rejects(session('ready',stale,'Chelsea'),/Maç değişti/);
}
await as(0);series=await session('ready',series,'Chelsea');await assert.rejects(session('propose_game',series,'anagram:easy'),/hazır olmadan/);
await as(1);series=await session('ready',series,'Chelsea');await db.exec('reset role');await db.query("update public.game_rooms set starts_at=clock_timestamp()-interval '1 second' where code=$1",[series.matchId]);
await as(0);series=await session('state',series);assert.equal(series.status,'waiting');assert.equal(series.round,1);assert.equal(series.myScore,0);assert.equal(series.team,null);
await as(0);series=await session('ready',series,'Chelsea');await as(1);series=await session('ready',series,'Arsenal');
await db.exec('reset role');await db.query("update public.game_rooms set starts_at=clock_timestamp()-interval '1 second' where code=$1",[series.matchId]);
await as(0);series=await session('answer',series,'cech');assert.equal(series.status,'playing');
series=await session('leave',series);assert.equal(series.status,'finished');assert.equal(series.won,false);
await db.exec('reset role');assert.equal((await db.query('select status from public.game_rooms where code=$1',[completed])).rows[0].status,'finished');
await db.exec('set role anon');await assert.rejects(db.query("select public.game_session('create','','','',null)"),/permission denied/);
await db.exec('set role authenticated');await assert.rejects(db.query('select * from public.game_sessions'),/permission denied/);
console.log('PASS: three-round club match, single match result, hidden selections, invalid-pair retry, stable room code, mutual switch/rematch consent, all four games, history preservation and stale/non-member rejection.');
await db.exec('reset role');
await db.exec(readFileSync(new URL('202612020001_solo_daily_rankings.sql',migrations),'utf8'));
await db.exec(readFileSync(new URL('202612050002_daily_question_visibility.sql',migrations),'utf8'));
async function solo(kind,action='state',day='',answer=''){return (await db.query('select public.game_solo_daily($1,$2,$3,$4) as data',[kind,action,day,answer])).rows[0].data;}
async function soloBoard(kind,period='week'){return (await db.query('select public.game_solo_board($1,$2) as data',[kind,period])).rows[0].data;}
await as(0);
assert.equal((await solo('clubs')).points,(await daily()).points);
for(const kind of ['career','anagram','more_less']) {
 const initial=await solo(kind);assert.equal(initial.started,false);assert.equal(initial.question,null);
 await assert.rejects(solo(kind,'start','2000-01-01'),/Yeni gün/);
 await assert.rejects(solo(kind,'answer',initial.day,'A'),/Önce/);
 const started=await solo(kind,'start',initial.day);assert.equal(started.started,true);
 const wire=JSON.stringify(started.question);assert.ok(!wire.includes('correctAnswer'));assert.ok(!wire.includes('playerName'));assert.ok(!wire.includes('valueA'),wire);assert.ok(!wire.includes('aliases'));
 await as(1);const other=await solo(kind,'start',initial.day);assert.deepEqual(other.question,started.question);
 await db.exec('reset role');const q=(await db.query('select question from public.game_solo_daily_questions where day=$1 and kind=$2',[initial.day,kind])).rows[0].question;
 await as(0);
 if(kind==='career') {
  assert.equal(started.availablePoints,100);
  const hint=await solo(kind,'hint',initial.day);assert.equal(hint.question.stages.length,3);assert.equal(hint.availablePoints,q.stages.length===3?0:80);
  const right=await solo(kind,'answer',initial.day,q.id);assert.equal(right.correct,true);assert.equal(right.points,hint.availablePoints);
  await as(1);for(let i=2;i<q.stages.length;i++)await solo(kind,'hint',initial.day);
  const all=await solo(kind,'answer',initial.day,q.id);assert.equal(all.points,0);assert.equal(all.correct,true);
 } else if(kind==='anagram') {
  const right=await solo(kind,'answer',initial.day,q.word);assert.equal(right.points,100);
  await db.exec('reset role');await db.query("update public.game_solo_daily_entries set started_at=clock_timestamp()-interval '21 seconds' where user_id=$1 and kind='anagram'",[users[1]]);
  await as(1);const expired=await solo(kind,'answer',initial.day,q.word);assert.equal(expired.points,0);assert.equal(expired.completed,true);
 } else {
  await assert.rejects(solo(kind,'answer',initial.day,'invalid'),/Geçerli/);
  assert.equal((await solo(kind,'answer',initial.day,q.correctAnswer)).points,100);
  await as(1);assert.equal((await solo(kind,'answer',initial.day,q.correctAnswer)).points,100);
 }
 await as(0);const result=await solo(kind);assert.equal(result.completed,true);
 assert.equal((await solo(kind,'pass',initial.day)).points,result.points);assert.equal((await solo(kind,'start',initial.day)).points,result.points);
 const board=await soloBoard(kind);assert.equal(board.me.points,result.points);assert.equal(board.me.played,1);assert.equal(board.participants,2);
 assert.equal((await soloBoard(kind,'day')).me.points,result.points);assert.equal((await soloBoard(kind,'previous')).participants,0);
 if(kind==='more_less'){assert.equal(board.rows[0].rank,1);assert.equal(board.rows[1].rank,1);}
 assert.ok(!JSON.stringify(board).includes(users[0]));
}
await db.exec('reset role');await db.exec('set role anon');
await assert.rejects(solo('clubs'),/permission denied/);await assert.rejects(soloBoard('clubs'),/permission denied/);
await as(0);for(const table of ['game_solo_daily_questions','game_solo_daily_entries'])await assert.rejects(db.query('select * from public.'+table),/permission denied/);
await assert.rejects(soloBoard('invalid'),/Geçersiz/);
console.log('PASS: four-game daily competition, private snapshots, immutable results, career hint scores, server anagram expiry, separate daily/weekly rankings, shared ranks and anonymous denial.');
await db.exec('reset role');
await db.exec(readFileSync(new URL('202612030001_group_daily_games.sql',migrations),'utf8'));
async function groupDaily(action='board',code='',value='',game='clubs',previous=false){return (await db.query('select public.game_group_daily($1,$2,$3,$4,$5) as data',[action,code,value,game,previous])).rows[0].data;}
await as(0);const dailyLeague=await groupDaily('create','','Daily test','career');
assert.equal(dailyLeague.game,'career');assert.equal(dailyLeague.board[0].points,0);
await as(1);await groupDaily('join',dailyLeague.code,'','career');
await as(2);await assert.rejects(groupDaily('board',dailyLeague.code),/üyesi/);
await db.exec('reset role');await db.query("update public.game_group_members set joined_at=clock_timestamp()-interval '1 day' where group_code=$1",[dailyLeague.code]);
await as(0);
for(const game of ['clubs','anagram','career','more_less']) {
 const board=await groupDaily('board',dailyLeague.code,'',game);
 assert.equal(board.board.length,2);assert.equal(board.game,game);
 const own=board.board.find(p=>p.id===users[0]);const general=await soloBoard(game);
 assert.equal(own.points,general.me.points);
 const old=await groupDaily('board',dailyLeague.code,'',game,true);assert.ok(old.board.every(p=>p.points===0));
}
const tied=await groupDaily('board',dailyLeague.code,'','more_less');assert.equal(tied.board[0].rank,tied.board[1].rank);
await assert.rejects(groupDaily('board',dailyLeague.code,'','invalid'),/Geçersiz/);
await db.exec('reset role');await db.exec('set role anon');await assert.rejects(groupDaily('board',dailyLeague.code),/permission denied/);
console.log('PASS: friend daily leagues for all four games, membership isolation, join-time boundary, separate points, shared ranks and previous week.');
await db.exec('reset role');
await db.exec(readFileSync(new URL('202612050001_league_rooms.sql',migrations),'utf8'));
const leagueRoom=async(action='list',kind='clubs')=>(await db.query('select public.game_group_room($1,$2,$3,$4) as x',[action,dailyLeague.code,kind,'easy'])).rows[0].x;
await as(0);const lr=await leagueRoom('create');
assert.equal(lr.league.code,dailyLeague.code);
assert.equal((await leagueRoom('create')).code,lr.code);
assert.ok((await leagueRoom()).rooms.some(r=>r.code===lr.code&&r.mine&&r.available));
await as(2);await assert.rejects(leagueRoom(),/lige katıl/);
await assert.rejects(session('join',lr),/lige katıl/);
await assert.rejects(rpc('join',lr.matchId),/lige katıl/);
await assert.rejects(db.query("select public.game_session_before_leagues('join',$1)",[lr.code]),/permission denied/);
await assert.rejects(db.query("select public.game_room_before_leagues('join',$1)",[lr.matchId]),/permission denied/);
await as(1);let lg=await session('join',lr);assert.equal(lg.league.code,dailyLeague.code);
assert.equal((await leagueRoom()).rooms.find(r=>r.code===lr.code).available,false);
await as(0);const proposed=await session('propose_game',lr,'anagram:easy');
await as(1);lg=await session('accept_game',lg,proposed.proposal.id);
assert.equal(lg.code,lr.code);assert.equal(lg.gameKind,'anagram');assert.equal(lg.league.code,dailyLeague.code);
assert.equal((await leagueRoom()).rooms.find(r=>r.code===lr.code).kind,'anagram');
await as(2);await assert.rejects(rpc('join',lg.matchId),/lige katıl/);
await as(1);await session('leave',lg);
assert.ok(!(await leagueRoom()).rooms.some(r=>r.code===lr.code));
await as(0);const normal=await session('create');assert.equal(normal.league,null);await session('leave',normal);
await db.exec('reset role');await db.exec('set role anon');await assert.rejects(leagueRoom(),/permission denied/);
console.log('PASS: league rooms, membership gates including legacy RPC, re-entry, room reuse, game switching and private tables.');
await db.exec('reset role');
await db.exec(readFileSync(new URL('202612050003_unified_league_points.sql',migrations),'utf8'));
const unifiedLeague=async(kind='all',previous=false)=>(await db.query("select public.game_league('board',$1,'',$2,'clubs',$3) as x",[dailyLeague.code,kind,previous])).rows[0].x;
await as(0);const oldLeague=await unifiedLeague();
if(oldLeague.weekStart<'2026-12-07') {assert.equal(oldLeague.unified,false);assert.deepEqual(oldLeague.board,(await groupDaily('board',dailyLeague.code)).board);}
await as(2);await assert.rejects(unifiedLeague(),/üyesi/);
await db.exec('reset role');
await db.query("update public.game_group_members set joined_at='2026-12-07 00:01:00+03' where group_code=$1",[dailyLeague.code]);
// Earlier daily tests use today's date. Clear their results in this isolated
// test database so they cannot leak into the fixed-week scoring assertions.
await db.exec("delete from public.game_daily_entries; delete from public.game_solo_daily_entries");
// Isolate fixed-week scoring fixtures from earlier tests using the real current date.
await db.exec("update public.game_rooms set finished_at='2026-11-29 12:00:00+03' where finished_at is not null");
for(let n=0;n<10;n++)await db.query(`insert into public.game_rooms(code,host_id,guest_id,game_kind,career_match,status,winner_id,created_at,starts_at,finished_at)
 values($1,$2,$3,$4,$5,'finished',$2,'2026-12-07 01:00:00+03','2026-12-07 01:01:00+03','2026-12-07 01:02:00+03')`,['LPTEST'+String(n).padStart(2,'0'),users[0],users[1],n<6?'clubs':'career',n>=6]);
await db.query(`insert into public.game_rooms(code,host_id,guest_id,game_kind,status,reason,comparison_data,created_at,starts_at,finished_at)
 values('LPDRAW01',$1,$2,'more_less','void','Berabere. Galibiyet ve mağlubiyet değişmedi.','{}','2026-12-07 01:00:00+03','2026-12-07 01:01:00+03','2026-12-07 01:02:00+03')`,[users[0],users[1]]);
await db.query(`insert into public.game_rooms(code,host_id,guest_id,game_kind,status,winner_id,created_at,finished_at)
 values('LPLOSS01',$1,$2,'anagram','finished',$2,'2026-12-07 01:00:00+03','2026-12-07 01:02:00+03'),
 ('LPCLOSE1',$1,$2,'more_less','void',null,'2026-12-07 01:00:00+03','2026-12-07 01:02:00+03'),
 ('LPEARLY1',$1,$2,'clubs','finished',$1,'2026-12-06 23:59:59+03','2026-12-07 01:02:00+03'),
 ('LPPLAY01',$1,$2,'clubs','playing',null,'2026-12-07 01:00:00+03',null)`,[users[0],users[1]]);
await db.exec(`insert into public.game_daily_questions select '2026-12-07',team_a,team_b,answer_ids,answers from public.game_daily_questions limit 1 on conflict do nothing;
 insert into public.game_solo_daily_questions select '2026-12-07',kind,question from public.game_solo_daily_questions where kind='career' limit 1 on conflict do nothing;`);
await db.query(`insert into public.game_daily_entries(user_id,day,completed_at,points) values($1,'2026-12-07','2026-12-07 02:00:00+03',100) on conflict(user_id,day) do update set points=100,completed_at=excluded.completed_at`,[users[0]]);
await db.query(`insert into public.game_solo_daily_entries(user_id,day,kind,completed_at,points,correct) values($1,'2026-12-07','career','2026-12-07 02:00:00+03',80,true) on conflict(user_id,day,kind) do update set points=80,completed_at=excluded.completed_at`,[users[0]]);
const scores=async(kind='all',week='2026-12-07')=>(await db.query('select public.game_league_scores($1,$2,$3,$4) as x',[dailyLeague.code,week,kind,'clubs'])).rows[0].x;
let score=(await scores()).find(p=>p.id===users[0]);assert.equal(score.points,1230);assert.equal(score.wins,10);assert.equal(score.draws,1);assert.equal(score.losses,1);assert.equal(score.played,12);assert.equal(score.win_rate,83);assert.equal(score.daily_points,180);
assert.equal((await scores()).find(p=>p.id===users[1]).points,150);
assert.equal((await scores('clubs')).find(p=>p.id===users[0]).points,700);
assert.equal((await scores('career')).find(p=>p.id===users[0]).points,480);
assert.equal((await scores('daily')).find(p=>p.id===users[0]).points,100);
assert.ok((await scores('all','2026-12-14')).every(p=>p.points===0));
await db.query("update public.game_rooms set winner_id=$1 where code in ('LPTEST00','LPTEST01','LPTEST02','LPTEST03','LPTEST04')",[users[1]]);
await db.query("update public.game_daily_entries set points=0 where user_id=$1 and day='2026-12-07'",[users[0]]);
await db.query("update public.game_solo_daily_entries set points=0 where user_id=$1 and day='2026-12-07'",[users[0]]);
await db.query("update public.game_rooms set status='void' where code='LPLOSS01'");
assert.equal((await scores())[0].rank,(await scores())[1].rank);
await as(0);await assert.rejects(scores(),/permission denied/);
await db.exec('reset role');await db.exec('set role anon');await assert.rejects(unifiedLeague(),/permission denied/);
console.log('PASS: unified league points, unlimited same-opponent matches, 100/50/0, daily sum, join boundary, closed/unfinished exclusion, weekly rollover, shared ranks and private aggregation.');
await db.exec('reset role');
await db.exec(readFileSync(new URL('202612060001_league_match_scope.sql',migrations),'utf8'));
assert.equal((await scores()).find(p=>p.id===users[0]).match_points,0,'normal rooms must not score');
await db.query("update public.game_rooms set league_code=$1 where code='LPTEST05'",[dailyLeague.code]);
assert.equal((await scores()).find(p=>p.id===users[0]).match_points,100);
await as(0);assert.equal((await unifiedLeague()).unified,true);
await db.exec('reset role');
await db.query("update public.game_group_members set joined_at='2026-01-01' where group_code=$1",[dailyLeague.code]);
await as(0);const scoped=await leagueRoom('create');
await as(1);let scopedGuest=await session('join',scoped);
await as(0);const switchScoped=await session('propose_game',scoped,'anagram:easy');
await as(1);scopedGuest=await session('accept_game',scopedGuest,switchScoped.proposal.id);
await db.exec('reset role');
assert.equal((await db.query('select league_code from public.game_rooms where code=$1',[scopedGuest.matchId])).rows[0].league_code,dailyLeague.code);
assert.equal((await db.query('select league_code from public.game_rooms where code=$1',[scoped.code])).rows[0].league_code,dailyLeague.code);
console.log('PASS: normal matches excluded, league matches included, current week enabled, game-switch association persisted.');

const resultsBefore=await db.query('select * from public.game_rooms order by code');
const recentMigration=readFileSync(new URL('202612110001_recent_research.sql',migrations),'utf8');
await db.exec(recentMigration);await db.exec(recentMigration);
const prelaunchMigration=readFileSync(new URL('202612120001_prelaunch_research.sql',migrations),'utf8');
await db.exec(prelaunchMigration);await db.exec(prelaunchMigration);
const expansion=readFileSync(new URL('202612140002_two_clubs_expansion.sql',migrations),'utf8');
await db.exec(expansion);await db.exec(expansion);
const turkey=readFileSync(new URL('202612140004_turkey_clubs.sql',migrations),'utf8');
await db.exec(turkey);await db.exec(turkey);
assert.equal(resolveClub('Başakşehir'),'İstanbul Başakşehir');
assert.equal(resolveClub('Rizespor'),'Çaykur Rizespor');
assert.equal(new Set(latestPlayers.flatMap(p=>p.clubs)).size,43);
assert.ok(answersFor(['Kayserispor','Konyaspor']).some(p=>p.name==='Deniz Türüç'));
assert.ok(answersFor(['Fenerbahçe','İstanbul Başakşehir']).some(p=>p.id==='emre'));
assert.equal(resolveClub('Spurs'),'Tottenham Hotspur');
assert.equal(resolveClub('PSV'),'PSV Eindhoven');
assert.equal(resolveClub('Leverkusen'),'Bayer Leverkusen');
assert.ok(answersFor(['Tottenham Hotspur','Bayern Munich']).some(p=>p.name==='Harry Kane'));
assert.ok(answersFor(['Napoli','Galatasaray']).some(p=>p.name==='Victor Osimhen'));
assert.ok(answersFor(['Sevilla','Bayern Munich']).some(p=>p.name==='Tanguy Nianzou'));
assert.equal(latestPlayers.reduce((total,p)=>total+p.clubs.length,0),2721);
assert.equal((await db.query('select count(*)::int n from (select distinct a,b from public.game_players p cross join lateral unnest(p.clubs) a cross join lateral unnest(p.clubs) b where a<b) pairs')).rows[0].n,629);
assert.deepEqual((await db.query('select * from public.game_rooms order by code')).rows,resultsBefore.rows);
assert.deepEqual((await db.query('select id,name,clubs from public.game_players order by id')).rows,latestPlayers.map(({id,name,clubs})=>({id,name,clubs:[...clubs]})).sort((a,b)=>a.id.localeCompare(b.id)));
for(const [table,file] of [['game_careers','career-trails'],['game_more_less_questions','more-less-questions']]){
 const rows=JSON.parse(readFileSync(new URL('../src/lib/'+file+'.json',import.meta.url),'utf8'));
 assert.deepEqual((await db.query('select data from public.'+table+' order by id')).rows.map(r=>r.data),rows.sort((a,b)=>a.id.localeCompare(b.id)));
 if(table==='game_careers')for(const r of rows)assert.ok(searchPlayers(r.playerName).some(p=>p.id===r.id),r.playerName);
}
const latestWords=JSON.parse(readFileSync(new URL('../src/lib/solo-anagrams.json',import.meta.url),'utf8'));
assert.deepEqual((await db.query('select word,player_name,difficulty from public.game_anagrams order by word')).rows,latestWords.map(({word,playerName,difficulty})=>({word,player_name:playerName,difficulty})).sort((a,b)=>a.word<b.word?-1:a.word>b.word?1:0));
assert.equal(latestPlayers.length,975);assert.equal(latestWords.length,623);
assert.equal((await db.query("select count(*)::int as n from public.game_careers where data->'stages' @> '[{\"endYear\":null}]'::jsonb")).rows[0].n,JSON.parse(readFileSync(new URL('../src/lib/career-trails.json',import.meta.url),'utf8')).filter(r=>r.stages.some(s=>s.endYear===null)).length);
console.log('PASS: recent batch catalog parity, 975 players, 623 anagrams, 109 careers, 565 questions; repeat-safe migration and unchanged results.');
await db.exec('reset role');
await db.exec(readFileSync(new URL('202612130001_comparison_speed.sql',migrations),'utf8'));
for(const [first,firstRight,secondRight] of [[1,true,true],[0,true,true],[0,false,true],[1,true,false],[1,false,false]]){
 await as(0); const {code}=await rpc('create_more_less');
 await as(1); await rpc('join',code); await rpc('ready',code);
 await as(0); await rpc('ready',code); await start(code);
 await db.exec('reset role');
 const correct=(await db.query("select comparison_data->>'correctAnswer' as a from public.game_rooms where code=$1",[code])).rows[0].a;
 const miss=correct==='A'?'B':'A';
 await as(first);
 const locked=await rpc('more_less_answer',code,firstRight?correct:miss);
 assert.equal(locked.status,'playing');
 assert.equal((await rpc('more_less_answer',code,firstRight?miss:correct)).myChoice,locked.myChoice);
 await as(1-first);
 assert.equal((await rpc('state',code)).opponentChoice,null);
 const end=await rpc('more_less_answer',code,secondRight?correct:miss);
 assert.equal(end.status,firstRight||secondRight?'finished':'void');
 assert.equal(end.won,firstRight?false:secondRight?true:null);
 await as(first);assert.equal((await rpc('state',code)).won,firstRight||secondRight?firstRight:null);
}
console.log('PASS: first correct wins for both seats, immutable answers, single correct and both wrong.');
await db.exec('reset role');
await db.exec(readFileSync(new URL('202612140001_anagram_words.sql',migrations),'utf8'));
const display=JSON.parse(readFileSync(new URL('../src/lib/anagram-display.json',import.meta.url),'utf8'));
for (const {word,puzzle} of (await db.query('select word,public.game_mix_words(word) puzzle from public.game_anagrams')).rows) {
 const groups=(str,sep)=>str.split(sep).map(part=>[...part].sort().join(''));
 assert.deepEqual(groups(puzzle,'/'),groups(display[word]??word.replaceAll('-',''),' '),word);
}
await db.exec("update public.game_anagrams set difficulty='medium' where word='TUNCAY SANLI'; update public.game_anagrams set difficulty='hard' where word<>'TUNCAY SANLI';");
await as(0);const turkishRound=await rpc('create_anagram','','medium');
await as(1);await rpc('join',turkishRound.code);await rpc('ready',turkishRound.code);
await as(0);await rpc('ready',turkishRound.code);await start(turkishRound.code);
const trPuzzle=(await rpc('state',turkishRound.code)).puzzle;
assert.match(trPuzzle,/^[TUNCAY]{6}\/[ŞANLI]{5}$/);
await as(1);assert.equal((await rpc('state',turkishRound.code)).puzzle,trPuzzle);
assert.equal((await rpc('answer',turkishRound.code,'Tuncay Şanlı')).won,true);
// In-memory fixtures only. Force a fresh shared daily puzzle with the same player.
await db.exec(`reset role;
 delete from public.game_solo_daily_entries where kind='anagram';
 delete from public.game_solo_daily_questions where kind='anagram';
 delete from public.game_anagrams where word<>'TUNCAY SANLI';`);
await as(0);const trDay=(await solo('anagram')).day;
const trDaily=await solo('anagram','start',trDay);
assert.match(trDaily.question.puzzle,/^[TUNCAY]{6}\/[ŞANLI]{5}$/);
assert.equal(trDaily.question.word,undefined);
await as(1);assert.deepEqual((await solo('anagram','start',trDay)).question,trDaily.question);
assert.equal((await solo('anagram','answer',trDay,'tuncay sanli')).correct,true);
console.log('PASS: Turkish anagram groups, shared duel and daily puzzles, ASCII answer.');
await db.exec('reset role');
await db.exec(readFileSync(new URL('202612140003_home_progress.sql',migrations),'utf8'));
await as(0);
const progress = async () => (await db.query('select public.game_daily_progress() n')).rows[0].n;
const beforeExpiry = await progress();
assert.ok(beforeExpiry >= 0 && beforeExpiry <= 3);
await db.exec("reset role; update public.game_solo_daily_entries set started_at=now()-interval '30 seconds' where kind='anagram'");
await as(0);
assert.equal(await progress(), beforeExpiry + 1);
console.log('PASS: daily progress counts expired anagrams.');
await db.exec('reset role');
await db.exec(readFileSync(new URL('202612140005_social_discovery.sql',migrations),'utf8'));
const social=async(action='poll',id=null,kind='clubs')=>(await db.query('select public.game_social($1,$2,$3) x',[action,id,kind])).rows[0].x;
const discovery=async(key='')=>(await db.query('select public.game_discovery($1) x',[key])).rows[0].x;
for(let i=3;i<13;i++){
 await db.exec('reset role');
 users.push('00000000-0000-0000-0000-'+String(i+1).padStart(12,'0'));
 await db.query('insert into auth.users values($1)',[users[i]]);
 await as(i);await db.query('select public.game_set_username($1)',['trial_'+i]);
}
await as(3);await social();
await as(1);await social('hide');
await as(0);assert.equal((await social()).online.length,0);
await assert.rejects(social('send',users[3]));
await assert.rejects(db.query('select * from public.game_presence'));
await as(1);await social('show');
await as(0);assert.ok((await social()).online.some(p=>p.id===users[1]));
const resetInviteClock=async()=>{await db.exec("reset role;update public.game_challenges set created=now()-interval '1 minute'");await as(0);};
const revokedChallenge=(await social('send',users[1],'career')).invite;
await social('cancel',revokedChallenge.id);
await as(1);await assert.rejects(social('accept',revokedChallenge.id));
await resetInviteClock();
const declinedChallenge=(await social('send',users[1],'anagram')).invite;
await as(1);await social('decline',declinedChallenge.id);
await as(0);assert.match((await social()).note,/reddedildi/);
await resetInviteClock();
const expiredChallenge=(await social('send',users[1],'more_less')).invite;
await db.exec("reset role;update public.game_challenges set expires=now()-interval '1 second'");
await as(1);await assert.rejects(social('accept',expiredChallenge.id));
await resetInviteClock();
const invitation=(await social('send',users[1])).invite;
await assert.rejects(social('accept',invitation.id));
await as(2);await assert.rejects(social('accept',invitation.id));
await as(1);assert.equal((await social()).invite.mine,false);
const accepted=(await social('accept',invitation.id)).room;
await assert.rejects(social('accept',invitation.id));
await as(0);let direct=(await social()).room;
assert.equal(direct.code,accepted.code);assert.ok(direct.opponent);assert.ok(!direct.league);
assert.equal((await social()).room,undefined);
await db.exec('reset role');
for(const id of users.slice(3))await db.query("insert into public.game_discoveries values($1,'sample','Arsenal','Chelsea','Other',true,0,0,0)",[id]);
for(let round=1;round<=2;round++){
 await as(0);direct=await session('ready',direct,'Chelsea');
 await as(1);direct=await session('ready',direct,'Arsenal');
 await as(0);await start(direct.matchId);direct=await session('answer',direct,'cech');
 const event='match/'+direct.matchId+'/'+round;
 assert.deepEqual(await discovery(event),{sample:10,picks:0,bonus:round===1?10:0});
 assert.equal((await discovery()).total,10);
 await as(1);assert.equal(await discovery(event),null);
 await session('next_round',direct,String(round));await as(0);direct=await session('next_round',direct,String(round));
}
await as(3);
const dailyClubs=await solo('clubs');
await solo('clubs','start',dailyClubs.day);
await db.exec('reset role');
const correctId=(await db.query('select answer_ids[1] as id from public.game_daily_questions where day=$1',[dailyClubs.day])).rows[0].id;
await as(3);await solo('clubs','answer',dailyClubs.day,correctId);
assert.equal((await discovery('daily/'+dailyClubs.day)).bonus,0);
console.log('PASS: presence privacy, directed challenges, session join, daily and duel rarity, repeat protection.');
const friendRpc=async(action,id=null,name='')=>(await db.query('select public.game_social($1,$2,$3,$4) x',[action,id,'clubs',name])).rows[0].x;
await as(4);await social();
await as(5);await social();
await assert.rejects(social('send',users[4]));
await assert.rejects(friendRpc('add_friend',null,'trial_5'));
await assert.rejects(db.query('select * from public.game_friendships'));
const sentFriend=await friendRpc('add_friend',null,' @TRIAL_4 ');
assert.deepEqual(sentFriend.contacts,[{id:users[4],name:'trial_4',status:'sent'}]);
assert.ok(!sentFriend.online.some(p=>p.id===users[4]));
await assert.rejects(friendRpc('accept_friend',users[4]));
await as(6);assert.deepEqual((await social()).contacts,[]);
await assert.rejects(friendRpc('accept_friend',users[5]));
await as(4);assert.equal((await social()).contacts[0].status,'received');
await assert.rejects(friendRpc('add_friend',null,'trial_5'));
assert.equal((await friendRpc('accept_friend',users[5])).contacts[0].status,'friends');
await as(5);assert.equal((await social()).online[0].id,users[4]);
const friendInvite=(await social('send',users[4],'anagram')).invite;
await as(4);const friendMatch=(await social('accept',friendInvite.id)).room;
assert.equal(friendMatch.gameKind,'anagram');
await as(5);assert.equal((await social()).room.code,friendMatch.code);
assert.deepEqual((await friendRpc('remove_friend',users[4])).contacts,[]);
await as(4);assert.deepEqual((await social()).contacts,[]);
await as(6);await friendRpc('add_friend',null,'trial_7');
await friendRpc('withdraw_friend',users[7]);await as(7);assert.deepEqual((await social()).contacts,[]);
await friendRpc('add_friend',null,'trial_6');await as(6);await friendRpc('reject_friend',users[7]);
await as(7);await assert.rejects(friendRpc('add_friend',null,'trial_6'),/24 saat/);
console.log('PASS: friend privacy, role checks, accept, direct match, removal, withdrawal and rejection.');
await db.exec('reset role');
await db.exec(readFileSync(new URL('202612140006_achievements.sql',migrations),'utf8'));
const badges=async(details=true)=>(await db.query('select public.game_achievements($1) x',[details])).rows[0].x;
await as(0);assert.equal((await badges()).gems,1);
await as(9);assert.equal((await badges()).streak,0);
await db.exec("reset role");
await db.query("insert into public.game_groups(code,name,owner_id) values('TROPHY01','Test kupa',$1)",[users[9]]);
for(const user of [users[9],users[10]])await db.query("insert into public.game_group_members values('TROPHY01',$1,now()-interval '25 days')",[user]);
for(let i=1;i<=7;i++){
 await db.query("insert into public.game_daily_questions select day-$1::int,team_a,team_b,answer_ids,answers from public.game_daily_questions where day=$2 on conflict do nothing",[i,dailyClubs.day]);
 await db.query("insert into public.game_daily_entries(user_id,day,points,completed_at) values($1,$2::date-$3::int,100,now()-$3::int*interval '1 day')",[users[9],dailyClubs.day,i]);
}
for(let i=0;i<5;i++)await db.query("insert into public.game_rooms(code,host_id,guest_id,status,winner_id,finished_at) values($1,$2,$3,'finished',$2,now())",['CUPTEST'+i,users[9],users[10]]);
await as(9);
assert.deepEqual(await badges(false),{streak:7});
const trophy=await badges();
assert.equal(trophy.titles.length,1);assert.equal(trophy.titles[0].name,'Test kupa');
assert.equal(trophy.run,5);assert.equal(trophy.best,7);assert.equal(trophy.played,5);
await as(10);assert.equal((await badges()).titles.length,0);
await db.exec("reset role");await db.query("delete from public.game_daily_entries where user_id=$1 and day=$2::date-1",[users[9],dailyClubs.day]);
await as(9);assert.equal((await badges()).streak,0);assert.equal((await badges()).best,6);
console.log('PASS: streak continuity, gap, best run, completed league titles and match wins.');
await db.exec('reset role');
await db.exec(readFileSync(new URL('202612140007_trophy_levels.sql',migrations),'utf8'));
await as(9);
assert.deepEqual(await badges(false),{streak:0});
assert.deepEqual((await badges()).byGame,{clubs:5,career:0,anagram:0,more_less:0});
assert.equal((await badges()).opponents,1);
assert.equal((await badges()).titles.length,1);
await db.exec("reset role");
await db.query(`insert into public.game_rooms(code,host_id,guest_id,status,winner_id,finished_at,game_kind,clubs_match,host_score,guest_score)
 values('SWEEP001',$1,$2,'finished',$2,now(),'clubs',true,0,3),
 ('SWEEP002',$2,$1,'finished',$1,now(),'clubs',true,0,3),
 ('SWEEP003',$2,$1,'finished',$2,now(),'clubs',true,2,1),
 ('SWEEP004',$2,$1,'playing',null,null,'clubs',true,2,0),
 ('SWEEP005',$2,$1,'finished',$2,now(),'anagram',false,0,0)`,[users[11],users[9]]);
for(const kind of ['anagram','career','more_less']){
 await db.query("insert into public.game_solo_daily_questions(day,kind,question) values($1::date-2,$2,'{}') on conflict do nothing",[dailyClubs.day,kind]);
 await db.query("insert into public.game_solo_daily_entries(user_id,day,kind,points,correct,completed_at) values($1,$2::date-2,$3,$4,true,now())",[users[9],dailyClubs.day,kind,kind==='career'?80:100]);
}
await as(9);
const extended=await badges();
assert.equal(extended.sweeps,1);assert.equal(extended.opponents,2);
assert.equal(extended.perfect,0);assert.equal(extended.byGame.anagram,1);
await db.exec("reset role");
await db.query("update public.game_solo_daily_entries set points=100 where user_id=$1 and kind='career'",[users[9]]);
await as(9);assert.equal((await badges()).perfect,1);
await as(10);assert.equal((await badges()).perfect,0);assert.equal((await badges()).sweeps,0);
console.log('PASS: trophy tiers, 3-0 wins, distinct opponents, game totals and 400-point days.');
await db.close();
