import fs from 'node:fs';
import assert from 'node:assert/strict';
import {players,normalizeName} from '../football-analyzer-mobile/game/data';
const base='scripts/research-20261128/';
const read=(p:string)=>JSON.parse(fs.readFileSync(p,'utf8'));
const save=(p:string,d:any)=>fs.writeFileSync(p,JSON.stringify(d,null,2)+'\n');
const sqlPath='supabase/migrations/202611280003_research_expansion_anagrams.sql';
assert.ok(!fs.existsSync(sqlPath),'Already imported');
const clubs=read(base+'two_clubs_batch_next.json'), ana=read(base+'anagram_batch_next.json'), careers=read(base+'career_routes_batch_next.json'), more=read(base+'more_less_batch_next.json');
const existing=new Map(players.map(p=>[p.id,p]));
const changes:any[]=[];
const supported=new Set(players.flatMap(p=>[...p.clubs]));
for(const p of clubs.accepted.newPlayers){
 assert.ok(!existing.has(p.playerId));
 const row={id:p.playerId,name:p.name,aliases:p.aliases,clubs:p.clubs.map((c:any)=>c.club),source:p.clubs[0].evidence[0].url};
 assert.ok(row.clubs.every((c:string)=>supported.has(c)),row.name);
 existing.set(row.id,row);changes.push(row);
}
for(const p of clubs.accepted.existingPlayerNewLinks){
 const old=existing.get(p.existingPlayerId);assert.ok(old);
 const row={...old,clubs:Array.from(new Set([...old.clubs,p.club])),source:p.evidence[0].url};existing.set(row.id,row);changes.push(row);
}
const routes:any[]=[];
for(const p of careers.accepted){
 // Amateur comeback completeness needs separate evidence.
 if(p.playerName==='Pavel Nedvěd')continue;
 const id=p.existingPlayerId||p.id;
 if(!existing.has(id)){
  const row={id,name:p.playerName,aliases:[p.playerName],clubs:[],source:p.source};existing.set(id,row);changes.push(row);
 }
 const player=existing.get(id)!;
 assert.equal(normalizeName(player.name),normalizeName(p.playerName));
 routes.push({id,playerName:player.name,aliases:Array.from(new Set([player.name,...player.aliases||[]])),stages:p.stages,source:p.source,sourceType:'secondary',reviewedAt:'2026-11-28',note:'Kaynakta yer alan A takım dönemleri. Wikipedia kaynaklıdır; kiralık dönemlerde yıllar örtüşebilir.'});
}
const words=ana.accepted.map((p:any)=>({word:p.word,playerName:p.playerName,difficulty:p.difficulty}));
const questions=more.accepted.map((p:any)=>({...p,period:p.scope.season||p.scope.edition||p.scope.statsCutoff||'Kaynak tablosundaki dönem',source:p.sources[0],reviewedAt:'2026-11-28',verification:'researcher-reviewed-official-tables'}));
const oldRoutes=read('src/lib/career-trails.json'),oldWords=read('src/lib/solo-anagrams.json'),oldQuestions=read('src/lib/more-less-questions.json');
for(const [rows,key] of [[oldRoutes.concat(routes),'id'],[oldWords.concat(words),'word'],[oldQuestions.concat(questions),'id']] as [any[],string][]){assert.equal(new Set(rows.map(x=>x[key])).size,rows.length);}
for(const p of [...changes,...routes,...words,...questions])assert.ok(!JSON.stringify([p.id,p.name,p.playerName,p.playerA,p.playerB]).includes('Hakan Şükür'));
const q=(s:string)=>"'"+s.replace(/'/g,"''")+"'";
const sql=['-- Researcher-reviewed data; provenance and deferred items are in scripts/research-20261128.','-- Additive catalog update only. No profiles, results or rooms are changed.','begin;'];
sql.push('insert into public.game_players(id,name,clubs) values\n'+changes.map(p=>'('+q(p.id)+','+q(p.name)+',array['+p.clubs.map(q).join(',')+']::text[])').join(',\n')+'\non conflict(id) do update set name=excluded.name,clubs=excluded.clubs;');
sql.push('insert into public.game_anagrams(word,player_name,difficulty) values\n'+words.map((p:any)=>'('+[p.word,p.playerName,p.difficulty].map(q).join(',')+')').join(',\n')+'\non conflict(word) do update set player_name=excluded.player_name,difficulty=excluded.difficulty;');
for(const [table,rows] of [['game_careers',routes],['game_more_less_questions',questions]] as [string,any[]][])sql.push('insert into public.'+table+'(id,data) values\n'+rows.map(p=>'('+q(p.id)+','+q(JSON.stringify(p))+')').join(',\n')+'\non conflict(id) do update set data=excluded.data;');
sql.push("notify pgrst,'reload schema';",'commit;');
fs.writeFileSync(sqlPath,sql.join('\n')+'\n');
save('football-analyzer-mobile/game/batch-five-players.json',changes);
save('src/lib/career-trails.json',oldRoutes.concat(routes));save('src/lib/solo-anagrams.json',oldWords.concat(words));save('src/lib/more-less-questions.json',oldQuestions.concat(questions));
let data=fs.readFileSync('football-analyzer-mobile/game/data.ts','utf8');
data='import batchFivePlayers from "./batch-five-players.json";\n'+data.replace('export const players: GamePlayer[] =','const beforeBatchFive: GamePlayer[] =');
data=data.replace('\nexport const pairs =','\nexport const players: GamePlayer[] = [...beforeBatchFive.map(p=>batchFivePlayers.find(n=>n.id===p.id)||p),...batchFivePlayers.filter(p=>!beforeBatchFive.some(n=>n.id===p.id))];\n\nexport const pairs =');
fs.writeFileSync('football-analyzer-mobile/game/data.ts',data);
const report={added:{clubPlayers:47,careerOnlyPlayers:changes.length-48,clubUpdates:1,anagrams:words.length,careers:routes.length,moreLess:questions.length},totals:{players:existing.size,anagrams:oldWords.length+words.length,careers:oldRoutes.length+routes.length,moreLess:oldQuestions.length+questions.length},sourcePolicy:'Researcher-reviewed evidence retained. Independent checks were samples, not exhaustive. Careers are explicitly secondary sources.',deferred:['All needsReview records in supplied files','Pavel Nedvěd: amateur comeback completeness unresolved'],excludedPlayerReintroduced:false};
save(base+'admission.json',report);console.log(report);

