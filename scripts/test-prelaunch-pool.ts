import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {players,normalizeName} from '../football-analyzer-mobile/game/data';
const read=(f:string)=>JSON.parse(readFileSync(f,'utf8'));
const key=(s:string)=>normalizeName(s).replace(/ /g,'');
const words=read('src/lib/solo-anagrams.json');
assert.equal(new Set(words.map((p:any)=>key(p.playerName))).size,words.length,'One puzzle per player');
const catalog=new Map(players.map(p=>[p.id,p]));
const aliases=new Map<string,Set<string>>();
for(const p of players)for(const name of [p.name,...(p.aliases||[])]){const k=key(name);if(!k)continue;const ids=aliases.get(k)||new Set<string>();ids.add(p.id);aliases.set(k,ids);}
const identity=(name:string,id?:string)=>{if(id&&catalog.has(id))return id;const ids=aliases.get(key(name));return ids?.size===1?Array.from(ids)[0]:key(name);};
const questions=read('src/lib/more-less-questions.json');
const seen=new Set<string>();
for(const p of questions){const k=[...[identity(p.playerA,p.playerAId),identity(p.playerB,p.playerBId)].sort(),p.metric||p.unit,p.scope?.competition,p.scope?.season||p.period].join('|');assert.ok(!seen.has(k),'Duplicate question '+p.id);seen.add(k);}
for(const p of read('src/lib/career-trails.json')){assert.ok(p.source?.startsWith('https://'));assert.ok(catalog.has(p.id));}
console.log('PASS: unique anagram identities, canonical question pairs, career identity and source links.');


