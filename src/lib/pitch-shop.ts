export type Venue={id:string;name:string;club:string;league:string;color:string;second:string}
export const leagues=['UZAT','Türkiye','İspanya','İngiltere','İtalya','Fransa']
const stadium=(id:string,name:string,club:string,league:number,color:string,second:string):Venue=>
 ({id,name,club,league:leagues[league],color,second})
export const venues=[
 stadium('grass','Çim Saha','UZAT',0,'#6aff8d','#008857'),
 stadium('ice','Kutup Işıkları','UZAT',0,'#63eaff','#234785'),
 stadium('neon','Neon Gece','UZAT',0,'#d696ff','#ef299b'),
 stadium('gs','RAMS Park','Galatasaray',1,'#ffb900','#bb1233'),
 stadium('fb','Chobani Stadyumu','Fenerbahçe',1,'#ffe500','#132766'),
 stadium('bjk','Tüpraş Stadyumu','Beşiktaş',1,'#ffffff','#101015'),
 stadium('ts','Papara Park','Trabzonspor',1,'#59c5ec','#831637'),
 stadium('barca','Spotify Camp Nou','Barcelona',2,'#145add','#b91142'),
 stadium('real','Santiago Bernabéu','Real Madrid',2,'#ffffff','#6341be'),
 stadium('ars','Emirates Stadium','Arsenal',3,'#f71938','#ffffff'),
 stadium('che','Stamford Bridge','Chelsea',3,'#1556db','#ffffff'),
 stadium('liv','Anfield','Liverpool',3,'#e30b32','#a00018'),
 stadium('mci','Etihad Stadium','Manchester City',3,'#82d3ff','#ffffff'),
 stadium('mun','Old Trafford','Manchester United',3,'#ed2324','#111114'),
 stadium('tot','Tottenham Hotspur Stadium','Tottenham Hotspur',3,'#ffffff','#192e54'),
 stadium('juv','Allianz Stadium','Juventus',4,'#eeeeee','#090909'),
 stadium('mil','San Siro','AC Milan',4,'#ee1636','#111114'),
 stadium('int','Giuseppe Meazza','Inter',4,'#166aff','#131316'),
 stadium('nap','Diego Armando Maradona','Napoli',4,'#00a7ef','#ffffff'),
 stadium('rom','Stadio Olimpico','Roma',4,'#ff9a25','#901735'),
 stadium('laz','Stadio Olimpico','Lazio',4,'#7cd6fc','#ffffff'),
 stadium('ata','New Balance Arena','Atalanta',4,'#1977ec','#090c14'),
 stadium('fio','Artemio Franchi','Fiorentina',4,'#9142de','#ffffff'),
 stadium('psg','Parc des Princes','Paris Saint-Germain',5,'#132e6a','#ed173e')
]
export const goods=[
 {id:'sun',title:'Güneş topu',price:60,tint:'#ffe244',slot:'ball'},
 {id:'frost',title:'Buz topu',price:60,tint:'#82e9ff',slot:'ball'},
 {id:'rose',title:'Gül altını kale',price:90,tint:'#ffa99e',slot:'goal'},
 {id:'plasma',title:'Plazma kale',price:90,tint:'#e499ff',slot:'goal'},
 {id:'meteor',title:'Meteor izi',price:120,tint:'#ff843e',slot:'trail'},
 {id:'comet',title:'Kuyruklu yıldız',price:0,tint:'#bd91ff',slot:'trail'}
] as const
export type Slot=typeof goods[number]['slot']
export type Wallet={
 season:string;coins:number;xp:number;pass:boolean;owned:string[]
 equipped:Partial<Record<Slot,string>>;adDay:string
}
export const passCost=150
export const tiers=[50,120,220,350,500]
const valid=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0
export function walletFor(day:string,stored?:Partial<Wallet>|null):Wallet{
 const season=day.slice(0,7)
 const same=stored?.season===season
 const owned=goods.filter(g=>Array.isArray(stored?.owned)&&stored.owned.includes(g.id)).map(g=>g.id)
 const equipped:Wallet['equipped']={}
 for(const g of goods)if(owned.includes(g.id)&&stored?.equipped?.[g.slot]===g.id)equipped[g.slot]=g.id
 return {season,coins:valid(stored?.coins)?stored.coins:100,xp:same&&valid(stored?.xp)?stored.xp:0,
  pass:same&&stored?.pass===true,owned,equipped,adDay:typeof stored?.adDay==='string'?stored.adDay:''}
}
export function buyOrEquip(w:Wallet,id:string):Wallet{
 const item=goods.find(g=>g.id===id)
 if(!item)return w
 const has=w.owned.includes(id)
 if(!has&&(!item.price||item.price>w.coins))return w
 return {...w,coins:w.coins-(has?0:item.price),owned:has?w.owned:[...w.owned,id],
  equipped:{...w.equipped,[item.slot]:w.equipped[item.slot]===id?undefined:id}}
}
function grant(w:Wallet,from:number,upgrade=false){
 const count=tiers.filter(n=>n>from&&w.xp>=n).length
 const earned=w.pass&&w.xp>=tiers[tiers.length-1]&&!w.owned.includes('comet')
 return {...w,coins:w.coins+count*((upgrade?0:15)+(w.pass?25:0)),owned:earned?[...w.owned,'comet']:w.owned}
}
export function upgrade(w:Wallet){
 if(w.pass||w.coins<passCost)return w
 return grant({...w,coins:w.coins-passCost,pass:true},-1,true)
}
export function earn(w:Wallet,won:boolean){
 return grant({...w,coins:w.coins+(won?20:10),xp:w.xp+(won?50:25)},w.xp)
}
export function adCredit(w:Wallet,day:string){
 return w.adDay===day?w:{...w,adDay:day,coins:w.coins+20}
}
