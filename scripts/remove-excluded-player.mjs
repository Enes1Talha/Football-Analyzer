import {readFileSync,writeFileSync} from 'node:fs';
const target='Hakan Şükür';
const files=['football-analyzer-mobile/game/reviewed-players.json','src/lib/solo-anagrams.json','src/lib/anagram-name-overrides.json','src/lib/career-trails.json','src/lib/more-less-questions.json'];
for(const file of files){
 const data=JSON.parse(readFileSync(file,'utf8'));
 const next=data.filter(p=>p.id!=='wd-Q192974'&&p.name!==target&&p.playerName!==target&&p.playerA!==target&&p.playerB!==target);
 writeFileSync(file,JSON.stringify(next,null,2)+'\n');
 console.log(file+': removed '+(data.length-next.length));
}
