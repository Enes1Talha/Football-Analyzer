import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { players } from '../football-analyzer-mobile/game/data';
import { careerTrails } from '../src/lib/career';

const destination = '../claude-arastirma';
const moreLessQuestions = JSON.parse(readFileSync('src/lib/more-less-questions.json','utf8'));
mkdirSync(destination, {recursive:true});
const words = new Map<string,{word:string;playerName:string;difficulty:string}>(JSON.parse(readFileSync('src/lib/solo-anagrams.json','utf8')).map((w:any)=>[w.word,w]));
const clubs=Array.from(new Set(players.flatMap(p=>Array.from(p.clubs)))).sort();
const turkish=new Set(['Galatasaray','Fenerbahçe','Beşiktaş','Trabzonspor']);
const pairs=[];
for(let i=0;i<clubs.length;i++) for(let j=i+1;j<clubs.length;j++) {
 if(!turkish.has(clubs[i])&&!turkish.has(clubs[j])) continue;
 const count=players.filter(p=>p.clubs.includes(clubs[i])&&p.clubs.includes(clubs[j])).length;
 pairs.push({clubs:[clubs[i],clubs[j]],knownAnswers:count});
}
const pending=JSON.parse(readFileSync('scripts/claude-batch1-admission.json','utf8')).players.filter((p:any)=>!p.accepted&&!players.some(existing=>existing.name===p.name));
const snapshot={
 snapshotDate:new Date().toLocaleDateString('sv-SE', {timeZone:'Europe/Istanbul'}),excludedPlayerIds:['wd-Q192974'],exclusionNote:'Do not propose or re-import this excluded player or questions featuring him.',purpose:'Research exclusion and gap list, not an official or exhaustive career database.',
 counts:{players:players.length,clubs:clubs.length,anagrams:words.size,careerTrails:careerTrails.length,moreLess:moreLessQuestions.length},supportedClubs:clubs,
 moreLessQuestions,
 careerTrails,
 players:players.map(p=>({id:p.id,name:p.name,aliases:p.aliases||[],clubs:p.clubs,source:p.source})).sort((a,b)=>a.name.localeCompare(b.name,'tr')),
 anagrams:Array.from(words.values()),
 priorityPairs:pairs.sort((a,b)=>a.knownAnswers-b.knownAnswers).slice(0,40),
 deferredFromBatchOne:pending.map((p:any)=>({name:p.name,id:p.id,reason:p.reason})),
 caveats:['Zero known answers means missing coverage, not proof that no such player exists.','Names and aliases are search hints; different players can share names.','Existing club lists are partial. New independently supported links may still be useful.']
};
if(players.length!==673 || words.size!==623 || careerTrails.length!==109) throw new Error('Snapshot counts changed; review before sharing.');
writeFileSync(destination+'/mevcut-oyun-havuzu.json',JSON.stringify(snapshot,null,2)+'\n');
writeFileSync(destination+'/mevcut-oyuncular.txt',snapshot.players.map(p=>p.name+' | '+p.clubs.join(', ')).join('\n')+'\n');
console.log(JSON.stringify({destination,...snapshot.counts}));
