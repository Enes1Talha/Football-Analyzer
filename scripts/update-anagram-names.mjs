import {readFileSync,writeFileSync} from 'node:fs';
const names='Arda Turan|Emre Belözoğlu|Arda Güler|Orkun Kökçü|Ozan Kabak|Çağlar Söyüncü|Uğurcan Çakır|Caner Erkin|Selçuk İnan|Tümer Metin|Mehmet Aurélio|Salih Uçan|Cenk Tosun|Kerem Aktürkoğlu|Ümit Davala|Okan Buruk|Hamit Altıntop|Oktay Derelioğlu|Rüştü Reçber|Sergen Yalçın|Cengiz Ünder|Mehmet Topal|Tanju Çolak|Aykut Kocaman|Volkan Demirel|Bülent Korkmaz|Tuncay Şanlı|Feyyaz Uçar|Fatih Tekke|Semih Şentürk|Hakan Çalhanoğlu|Mesut Özil|İlkay Gündoğan'.split('|');
const old=JSON.parse(readFileSync('src/lib/solo-anagrams.json','utf8'));
const overrides=names.map(name=>{
 const row=old.find(w=>w.playerName===name); if(!row)throw Error(name);
 const word=name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').toUpperCase().replace(/[^A-Z ]/g,'');
 const length=word.replace(/ /g,'').length;
 return {...row,word,difficulty:length<=8?'easy':length<=12?'medium':'hard'};
});
writeFileSync('src/lib/anagram-name-overrides.json',JSON.stringify(overrides,null,2)+'\n');
const quote=s=>"'"+s.replaceAll("'","''")+"'";
const sql='-- Use recognizable full names, not isolated Turkish surnames. Existing rounds keep their original solution.\nbegin;\n'+overrides.map(w=>'update public.game_anagrams set word='+quote(w.word)+', difficulty='+quote(w.difficulty)+' where player_name='+quote(w.playerName)+';').join('\n')+'\ncommit;\n';
writeFileSync('supabase/migrations/202611280001_anagram_full_names.sql',sql);
