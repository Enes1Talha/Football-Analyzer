import fs from 'node:fs';
import {players,normalizeName} from '../football-analyzer-mobile/game/data';
const base='scripts/research-20261128/';
const read=(n:string)=>JSON.parse(fs.readFileSync(base+n+'_batch_next.json','utf8'));
const clubs=read('two_clubs'),ana=read('anagram'),career=read('career_routes'),more=read('more_less');
const key=(s:string)=>normalizeName(s).replace(/ /g,'');
const oldAna=JSON.parse(fs.readFileSync('src/lib/solo-anagrams.json','utf8'));
const oldCareer=JSON.parse(fs.readFileSync('src/lib/career-trails.json','utf8'));
const oldMore=JSON.parse(fs.readFileSync('src/lib/more-less-questions.json','utf8'));
const issues:any[]=[];
const blocked=(p:any)=>JSON.stringify([p.name,p.playerName,p.playerA,p.playerB,p.id]).includes('wd-Q192974')||[p.name,p.playerName,p.playerA,p.playerB].filter(Boolean).some((n:string)=>key(n)==='hakansukur');
for(const [game,rows] of Object.entries({clubs:clubs.accepted.newPlayers,anagrams:ana.accepted,careers:career.accepted,moreLess:more.accepted}) as [string,any[]][]) {
 const ids=new Set();
 for(const row of rows) {
  if(ids.has(row.id))issues.push({game,id:row.id,reason:'duplicate id'});
  ids.add(row.id);
  if(blocked(row))issues.push({game,id:row.id,reason:'excluded player'});
 }
}
const duplicates=clubs.accepted.newPlayers.flatMap((p:any)=>{
 const names=[p.name,...p.aliases].map(key);
 const existing=players.filter(x=>[x.name,...(x.aliases||[])].some(n=>names.includes(key(n))));
 return existing.length?[{candidate:p.name,existing:existing.map(x=>({id:x.id,name:x.name})),review:'Names/aliases overlap; verify identity before assigning a new ID.'}]:[];
});
for(const p of ana.accepted) {
 if(oldAna.some((x:any)=>key(x.word)===key(p.word)))issues.push({game:'anagrams',id:p.id,reason:'existing normalized answer'});
 if(key(p.word)!==key(p.normalizedAnswer))issues.push({game:'anagrams',id:p.id,reason:'normalization mismatch'});
}
for(const p of career.accepted) {
 if(oldCareer.some((x:any)=>key(x.playerName)===key(p.playerName)))issues.push({game:'careers',id:p.id,reason:'existing route'});
 for(let i=0;i<p.stages.length;i++)if(p.stages[i].startYear>p.stages[i].endYear||(i&&p.stages[i].startYear<p.stages[i-1].startYear))issues.push({game:'careers',id:p.id,reason:'invalid stage chronology'});
}
const repeatCandidates:any[]=[];
for(const p of more.accepted) {
 if(p.correctAnswer!==(p.valueA>p.valueB?'A':p.valueA<p.valueB?'B':'equal'))issues.push({game:'moreLess',id:p.id,reason:'wrong answer'});
 const pair=[key(p.playerA),key(p.playerB)].sort().join('|');
 const similar=oldMore.filter((x:any)=>[key(x.playerA),key(x.playerB)].sort().join('|')===pair);
 if(similar.length)repeatCandidates.push({id:p.id,similar:similar.map((x:any)=>({id:x.id,prompt:x.prompt,scope:x.scope,metric:x.metric})),prompt:p.prompt,scope:p.scope,metric:p.metric});
}
const report={date:'2026-11-28',current:{players:players.length,anagrams:oldAna.length,careers:oldCareer.length,moreLess:oldMore.length},submitted:{players:clubs.accepted.newPlayers.length,anagrams:ana.accepted.length,careers:career.accepted.length,moreLess:more.accepted.length},issues,identityOverlaps:duplicates,questionPairOverlaps:repeatCandidates,sourceAudit:'Pending individual evidence review; researcher accepted is not application approval.'};
fs.writeFileSync(base+'admission-review.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
