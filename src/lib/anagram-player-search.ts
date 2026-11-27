import {players, normalizeName} from '../../football-analyzer-mobile/game/data';
import words from './solo-anagrams.json';

// Search the whole catalog, never narrow suggestions to the current puzzle.
const entries = new Map<string, {name:string; answer:string; aliases:readonly string[]}>();
for (const player of players) entries.set(normalizeName(player.name), {name:player.name, answer:player.name, aliases:player.aliases||[]});
for (const word of words) {
 const key=normalizeName(word.playerName);
 const existing=entries.get(key);
 entries.set(key,{name:word.playerName,answer:word.word,aliases:existing?.aliases||[]});
}
export function searchAnagramPlayers(query:string) {
 const q=normalizeName(query);
 if(q.length<2)return [];
 const tokens=q.split(/\s+/);
 return Array.from(entries.values()).filter(p=>[p.name,...p.aliases].some(name=>tokens.every(t=>normalizeName(name).includes(t))))
  .sort((a,b)=>Number(normalizeName(b.name).startsWith(q))-Number(normalizeName(a.name).startsWith(q))||a.name.localeCompare(b.name,'tr'))
  .slice(0,12);
}

