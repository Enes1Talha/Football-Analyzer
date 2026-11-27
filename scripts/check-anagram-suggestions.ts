import assert from 'node:assert/strict';
import {searchAnagramPlayers} from '../src/lib/anagram-player-search';
import {isCorrect} from '../src/lib/solo-game';
import words from '../src/lib/solo-anagrams.json';
assert.equal(searchAnagramPlayers('e').length,0);
const emre=searchAnagramPlayers('emr');
assert(emre.some(p=>p.name==='Emre Mor'));
assert(emre.some(p=>p.name==='Emre Belözoğlu'));
for(const w of words) {
 const selection=searchAnagramPlayers(w.playerName).find(p=>p.name===w.playerName);
 assert(selection,'Missing '+w.playerName);
 assert(isCorrect({key:w.word,kind:'anagram',difficulty:'easy',word:w.word},selection.answer),'Wrong mapping '+w.playerName);
}
assert(searchAnagramPlayers('ozil').some(p=>p.name.includes('Özil')));
console.log('PASS: short query, Emre suggestions, Turkish normalization, all '+words.length+' answer mappings');
