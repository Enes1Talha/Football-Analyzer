import fs from 'node:fs';
import assert from 'node:assert/strict';
import {players} from '../football-analyzer-mobile/game/data';

// Explicitly imports accepted records only; original evidence and review queues stay intact.
const base='scripts/research-20261211/';
const read=(f:string)=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const save=(f:string,d:unknown)=>fs.writeFileSync(f,JSON.stringify(d,null,2)+'\n');
const input=(n:string)=>read(base+n+'_recent_batch_1.json');
const key=(s:string)=>s.toLowerCase().replace(/æ/g,'ae').replace(/ø/g,'o').replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
const migration='supabase/migrations/202612110001_recent_research.sql';
assert.ok(!fs.existsSync(migration),'Already imported; do not duplicate this batch');
const tc=input('two_clubs'),an=input('anagram'),cr=input('career_routes'),ml=input('more_less');
const oldWords=read('src/lib/solo-anagrams.json'),oldRoutes=read('src/lib/career-trails.json'),oldQuestions=read('src/lib/more-less-questions.json');
assert.deepEqual([players.length,oldWords.length,oldRoutes.length,oldQuestions.length],[591,323,52,215]);
const existing=new Map<string,any>(players.map(p=>[p.id,p]));
const supported=new Set(players.flatMap(p=>[...p.clubs]));
const changes=new Map<string,any>();
const blocked=(p:any)=>assert.ok(!['wd-Q192974','hakansukur'].some(k=>[p.id,p.name,p.playerName,p.displayName,p.playerA,p.playerB].filter(Boolean).some(v=>v===k||key(v)===k)),'Excluded identity');
function put(p:any){blocked(p);existing.set(p.id,p);changes.set(p.id,p);}
for(const p of tc.accepted.newPlayers){
 blocked(p);assert.ok(!existing.has(p.id));
 assert.ok(!Array.from(existing.values()).some(x=>key(x.name)===key(p.name)),p.name+' already exists');
 assert.ok(p.clubs.length>=2 && new Set(p.clubs).size===p.clubs.length);
 for(const club of p.clubs){assert.ok(supported.has(club),club);assert.ok(p.evidenceByClub[club]?.some((e:any)=>e.tier==='official'&&e.url?.startsWith('https://')),p.name+': missing evidence');}
 put({id:p.id,name:p.name,aliases:p.aliases,clubs:p.clubs,source:p.evidenceByClub[p.clubs[0]][0].url});
}
for(const p of tc.accepted.newLinksToExistingPlayers){
 const old=existing.get(p.id);assert.ok(old);assert.equal(key(old.name),key(p.name));assert.ok(supported.has(p.addClub));
 put({...old,clubs:Array.from(new Set([...old.clubs,p.addClub])),aliases:Array.from(new Set([...(old.aliases||[]),p.addAlias].filter(Boolean))),source:p.evidence[0].url});
}
const routes=cr.accepted.map((p:any)=>{
 if(p.playerName==='William Saliba'){
  p.stages=p.stages.filter((s:any)=>s.club!=='Arsenal');
  p.stages.push({club:'Arsenal',startYear:2022,endYear:null,loan:false,source:'https://arsenal-fc.shorthandstories.com/saliba-loving-life-in-london-on-and-off-the-pitch/index.html',sourceTier:'official',note:'First senior Arsenal appearances after the loan spells, from August 2022.'});
 }
 if(p.playerName==='Viktor Gyökeres'){
  p.stages.splice(1,0,{club:'Brighton & Hove Albion',startYear:2018,endYear:2021,loan:false,source:'https://www.brightonandhovealbion.com/media-article/Gyokeres-joins-Sky-Blues',sourceTier:'official',note:'Eight senior cup appearances; zero league appearances is not zero official appearances.'});
  p.excludedFromRoute=p.excludedFromRoute.filter((s:string)=>!s.startsWith('Brighton'));
 }
 p.stopCount=p.stages.length;
 blocked(p);assert.ok(!oldRoutes.some((x:any)=>key(x.playerName)===key(p.playerName)),'Existing route '+p.playerName);
 let person=p.poolPlayerId?existing.get(p.poolPlayerId):Array.from(existing.values()).find(x=>key(x.name)===key(p.playerName));
 if(!person){person={id:p.id,name:p.playerName,aliases:p.aliases||[],clubs:[],source:p.source};put(person);}
 assert.equal(key(person.name),key(p.playerName));assert.ok(p.stages.length>=3);
 p.stages.forEach((s:any,i:number)=>{assert.ok(Number.isInteger(s.startYear));assert.ok(s.endYear===null||Number.isInteger(s.endYear)&&s.endYear>=s.startYear);assert.ok(!i||s.startYear>=p.stages[i-1].startYear);assert.ok(s.endYear!==null||i===p.stages.length-1);});
 return {...p,id:person.id,playerName:person.name,aliases:Array.from(new Set([person.name,...(person.aliases||[]),...(p.aliases||[])])),sourceType:'secondary',reviewedAt:'2026-12-11',note:'10 Aralık 2026 itibarıyla A takım kariyeri. Devam eden dönemler bu tarihe göredir; kiralık dönemlerde yıllar örtüşebilir.'};
});
const words=an.accepted.map((p:any)=>{
 blocked(p);assert.ok(['easy','medium','hard'].includes(p.difficulty));
 assert.equal(key(p.normalizedAnswer).split('').sort().join(''),key(p.puzzleText).split('').sort().join(''),p.displayName);
 assert.equal(key(p.normalizedAnswer).length,p.letterCount);
 return {word:p.normalizedAnswer,playerName:p.displayName,difficulty:p.difficulty};
});
const fixedWords=oldWords.map((p:any)=>p.word==='SOLSKJR'?{...p,word:'SOLSKJAER'}:p);
const questions=ml.accepted.map((p:any)=>{
 blocked(p);assert.ok(Number.isFinite(p.valueA)&&Number.isFinite(p.valueB)&&p.valueA>=0&&p.valueB>=0);
 assert.notEqual(key(p.playerA),key(p.playerB));assert.equal(p.correctAnswer,p.valueA>p.valueB?'A':p.valueA<p.valueB?'B':'equal');
 assert.equal(p.scope.seasonCompleted,true);assert.ok(p.sources.length>0&&p.evidence.length>0);
 return {...p,reviewedAt:'2026-12-11',verification:'researcher-reviewed-official-tables'};
});
const unique=(rows:any[],fn:(p:any)=>string)=>assert.equal(new Set(rows.map(fn)).size,rows.length,'Duplicate catalog entries');
unique(fixedWords.concat(words),p=>key(p.word));unique(oldRoutes.concat(routes),p=>p.id);unique(oldQuestions.concat(questions),p=>p.id);
unique(questions,p=>[...([key(p.playerA),key(p.playerB)].sort()),p.metric,p.scope.competition,p.scope.season].join('|'));
for(const p of questions)assert.ok(!oldQuestions.some((o:any)=>o.metric===p.metric&&o.scope?.competition===p.scope.competition&&o.scope?.season===p.scope.season&&[key(o.playerA),key(o.playerB)].sort().join('|')===[key(p.playerA),key(p.playerB)].sort().join('|')),'Repeated question '+p.id);
const q=(s:string)=>"'"+s.replace(/'/g,"''")+"'";
const sql=['-- Accepted researcher records; provenance and pending entries: scripts/research-20261211.','-- Catalog only: does not alter rooms, profiles, match results, or league points.','begin;'];
sql.push('insert into public.game_players(id,name,clubs) values\n'+Array.from(changes.values()).map(p=>'('+q(p.id)+','+q(p.name)+',array['+p.clubs.map(q).join(',')+']::text[])').join(',\n')+'\non conflict(id) do update set name=excluded.name,clubs=excluded.clubs;');
sql.push("update public.game_anagrams set word='SOLSKJAER' where word='SOLSKJR' and player_name='Ole Gunnar Solskjær';");
sql.push('insert into public.game_anagrams(word,player_name,difficulty) values\n'+words.map((p:any)=>'('+[p.word,p.playerName,p.difficulty].map(q).join(',')+')').join(',\n')+'\non conflict(word) do update set player_name=excluded.player_name,difficulty=excluded.difficulty;');
for(const [table,rows] of [['game_careers',routes],['game_more_less_questions',questions]] as [string,any[]][])sql.push('insert into public.'+table+'(id,data) values\n'+rows.map(p=>'('+q(p.id)+','+q(JSON.stringify(p))+')').join(',\n')+'\non conflict(id) do update set data=excluded.data;');
sql.push("notify pgrst,'reload schema';",'commit;');
// All validations above complete before any application catalog is changed.
save(base+'before.json',{players,words:oldWords,routes:oldRoutes,questions:oldQuestions});
save('football-analyzer-mobile/game/batch-six-players.json',Array.from(changes.values()));
save('src/lib/solo-anagrams.json',fixedWords.concat(words));save('src/lib/career-trails.json',oldRoutes.concat(routes));save('src/lib/more-less-questions.json',oldQuestions.concat(questions));
fs.writeFileSync(migration,sql.join('\n')+'\n');
let data=fs.readFileSync('football-analyzer-mobile/game/data.ts','utf8');
data='import batchSixPlayers from "./batch-six-players.json";\n'+data.replace('export const players: GamePlayer[] =','const beforeBatchSix: GamePlayer[] =');
data=data.replace('\nexport const pairs =','\nexport const players: GamePlayer[] = [...beforeBatchSix.map(p=>batchSixPlayers.find(n=>n.id===p.id)||p),...batchSixPlayers.filter(p=>!beforeBatchSix.some(n=>n.id===p.id))];\n\nexport const pairs =');
fs.writeFileSync('football-analyzer-mobile/game/data.ts',data);
const report={date:'2026-12-11',added:{clubPlayers:38,careerOnlyPlayers:existing.size-players.length-38,clubLinks:1,anagrams:words.length,careers:routes.length,moreLess:questions.length},totals:{players:existing.size,anagrams:fixedWords.length+words.length,careers:oldRoutes.length+routes.length,moreLess:oldQuestions.length+questions.length},deferred:{clubPlayers:tc.needsReview.length,careers:cr.needsReview.length},corrections:['SOLSKJR → SOLSKJAER','Saliba: Arsenal appearances start in 2022, after the loan spells','Gyökeres: Brighton senior cup appearances included'],sourcePolicy:'Researcher-reviewed accepted records. Original evidence preserved; independent checks are samples, not a full re-audit. Career sources are secondary and frozen at 2026-12-10.',productionApplied:false};
save(base+'admission.json',report);console.log(JSON.stringify(report,null,2));
