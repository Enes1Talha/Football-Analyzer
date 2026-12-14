export interface PosterProps {
  game: string;
  won: boolean;
  draw: boolean;
  room: {
    opponent?: string | null;
    myScore?: number | null;
    opponentScore?: number | null;
    clubsMatch?: boolean;
    careerMatch?: boolean;
  };
}

function escapeXml(value:string) {
  return value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
}

export function matchPoster({game,won,draw,room}:PosterProps, username:string) {
  const lime='#39ff14', cyan='#00ffff';
  const accent=draw?cyan:won?lime:'#ff626e';
  const score=room.clubsMatch||room.careerMatch;
  const left=username?'@'+username:'Ben', right='@'+room.opponent;
  const title=draw?'BERABERE':won?'KAZANDIM':'KAYBETTİM';
  const line=(value:string,y:number,size:number,color='#fff',x=540)=>
    `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="bold" fill="${color}">${escapeXml(value)}</text>`;
  const size=Math.min(52,Math.floor(800/Math.max(left.length,right.length)));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
    <defs><linearGradient id="pitch" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#17341f"/><stop offset="55%" stop-color="#080b0a"/><stop offset="100%" stop-color="#073236"/></linearGradient></defs>
    <rect width="1080" height="1920" fill="url(#pitch)"/>
    <g fill="none" stroke="#325347" stroke-width="4">
      <rect x="54" y="62" width="972" height="1796" rx="16"/>
      <path d="M260 62v130h560V62M260 1858v-130h560v130M54 960h972"/>
      <circle cx="540" cy="960" r="304"/>
    </g>
    ${line('90+  UZAT',352,80,lime)}
    ${line(game,515,55,cyan)}
    ${line(title,688,114,accent)}
    <rect x="112" y="768" width="856" height="474" rx="44" fill="#090e0c" stroke="#38524a" stroke-width="3"/>
    ${line(left,866,size,lime)}
    ${line(score?(room.myScore??0)+' – '+(room.opponentScore??0):'VS',1070,166)}
    ${line(right,1184,size,cyan)}
    ${line(draw?'Eşitliği kim bozacak?':won?'Sıradaki rakibim kim?':'Rövanş zamanı!',1480,64)}
    ${line('Son düdük senden.',1590,44,'#b6c9bf')}
  </svg>`;
}
