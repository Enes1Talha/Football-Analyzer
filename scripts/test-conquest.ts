import assert from 'node:assert/strict'
import {initial,targets,resolve,rounds,score,chooseBotTarget} from '../src/lib/conquest'
assert.deepEqual(targets(initial,1),[0,6,10])
assert.deepEqual(targets(initial,2),[4,8,14])
const b=resolve(initial,1,6,1).next
assert.equal(score(b,1),2)
assert.equal(resolve(b,2,6,2).next[6],1)
assert.equal(resolve(b,2,6,null).next[6],1)
assert.equal(resolve(b,2,6,1).next[6],1)
assert.equal(resolve(b,2,5,2).next[5],1)
assert.equal(resolve(b,rounds,0,null).winner,1)
assert.equal(resolve(initial,rounds,0,null).winner,null)
assert.equal(resolve(initial,rounds+1,-1,2).winner,2)
assert.deepEqual(resolve(initial,1,6,2).next,initial)
assert(!targets(initial,1).includes(8))
assert(!targets(initial,1).includes(9))
const cut=[...initial]
cut[3]=1
assert(!targets(cut,1).includes(4))
assert(!targets(cut,1).includes(8))
const green=[...b]
green[7]=1
assert(targets(green,1).includes(8))
assert(!targets(green,1).includes(9))
green[8]=1
assert(targets(green,1).includes(9))
assert.equal(resolve(green,7,9,1).winner,1)
assert.equal(resolve(green,7,9,2).winner,null)
assert.equal(resolve(green,7,9,null).winner,null)
const blue=[...initial]
blue[6]=blue[7]=blue[8]=2
assert.equal(chooseBotTarget(blue),5)
assert.equal(resolve(blue,8,5,2).winner,2)
assert.equal(resolve(blue,8,5,1).winner,null)
for(let match=0;match<100;match++){
 let board=initial
 for(let r=1;r<=rounds;r++){
  const side=r%2?1:2
  const options=targets(board,side)
  const i=side===2?chooseBotTarget(board):options[0]
  assert(options.includes(i))
  const {next,winner}=resolve(board,r,i,Math.random()<.5?1:2)
  board=next
  if(winner)break
 }
}
console.log('Conquest OK')


import {questionFor,awards,complete,blankRecord} from '../src/lib/conquest-quiz'
for(let i=0;i<100;i++){
 const seen:string[]=[]
 for(let j=0;j<15;j++){
  const q=questionFor(j,seen)
  assert.equal(q.kind,Math.floor(j/5))
  assert(q.prompt&&q.options[q.correct]&&q.detail)
  assert.equal(new Set(q.options).size,3)
 }
 assert.equal(new Set(seen).size,15)
}
let record=blankRecord
for(let i=0;i<5;i++) record=complete(record,true,true,2)
assert(awards(record).every(m=>m.count>=m.needed))
assert.equal(complete(record,false,true,2).streak,0)
assert.equal(complete(record,false,true,2).goals,5)
assert.equal(complete(record,false,false,1).best,5)
console.log('Quiz and awards OK')

import {turnSide,isGoalTaken,dayKey,fieldLayout,matchRandom} from '../src/lib/conquest'
assert.equal(dayKey(new Date('2026-12-16T20:59:59Z')),'2026-12-16')
assert.equal(dayKey(new Date('2026-12-16T21:00:00Z')),'2026-12-17')
assert.equal(turnSide(1,2),2)
assert.equal(turnSide(15,1),1)
assert.equal(resolve(initial,1,8,2,2).next[8],2)
const defense=resolve(green,15,9,2)
assert.equal(defense.winner,1)
assert.equal(isGoalTaken(defense.next),false)
assert.equal(isGoalTaken(resolve(green,15,9,1).next),true)
assert.equal(isGoalTaken(resolve(blue,15,5,2,2).next),true)
const fields=new Set<string>()
for(let i=0;i<1000;i++){
 const daily=fieldLayout(matchRandom('day'+i))
 fields.add(daily.join(','))
 assert.deepEqual(daily,daily.slice().reverse())
 assert.deepEqual(daily,fieldLayout(matchRandom('day'+i)))
 for(const team of [1,2] as const){
  assert.deepEqual(targets(initial,team).map(i=>daily[i]).sort(),[0,1,2])
 }
 for(const kind of [0,1,2])assert([4,5].includes(daily.filter(k=>k===kind).length))
}
assert(fields.size>50)
let goalWins=0
for(let i=0;i<300;i++){
 const random=matchRandom('match-'+i)
 let state=initial
 const starter=i%2===0?1:2
 for(let r=1;r<=15;r++){
  const side=turnSide(r,starter)
  const choices=targets(state,side)
  const t=side===2?chooseBotTarget(state,i%3,random):
    choices.includes(9)?9:choices[Math.floor(random()*choices.length)]
  assert(choices.includes(t))
  const first=random()<.5?1:2
  const result=resolve(state,r,t,first,starter)
  state=result.next
  if(isGoalTaken(state)){
   assert.equal(result.winner,first)
   goalWins++
   break
  }
  if(r<15)assert.equal(result.winner,null)
 }
}
assert(goalWins>0)
for(let kind=0;kind<3;kind++){
 const s1:string[]=[],s2:string[]=[]
 for(let r=0;r<15;r++){
  const q=questionFor(9,s1,kind,matchRandom('q'+r),true)
  assert.deepEqual(q,questionFor(9,s2,kind,matchRandom('q'+r),true))
  assert.equal(new Set(q.options).size,3)
  if(kind===1)assert.notEqual(q.correct,2)
 }
}
console.log('Layouts, rematches, daily, goals OK',fields.size,goalWins)

import {venues, earn, upgrade, buyOrEquip, adCredit, walletFor} from '../src/lib/pitch-shop'
assert.equal(new Set(venues.map(v=>v.id)).size,24)
assert.equal(venues.filter(v=>v.league==='Türkiye').length,4)
assert.equal(venues.filter(v=>v.league==='İngiltere').length,6)
let wallet=walletFor('2026-12-16')
assert.equal(upgrade(wallet),wallet)
assert.equal(buyOrEquip(wallet,'comet'),wallet)
const bought=buyOrEquip(wallet,'sun')
assert.equal(bought.coins,40)
assert.equal(buyOrEquip(bought,'sun').coins,40)
assert.equal(buyOrEquip(bought,'meteor'),bought)
assert.equal(buyOrEquip(bought,'sun').equipped.ball,undefined)
assert.equal(earn(wallet,false).coins,110)
for(let i=0;i<2;i++)wallet=earn(wallet,true)
assert.equal(wallet.coins,155)
wallet=upgrade(wallet)
assert.equal(wallet.coins,30)
assert.equal(upgrade(wallet),wallet)
for(let i=0;i<8;i++)wallet=earn(wallet,true)
assert.equal(wallet.coins,350)
assert(wallet.owned.includes('comet'))
assert.equal(earn(wallet,true).coins,370)
wallet=adCredit(wallet,'2026-12-16')
assert.equal(adCredit(wallet,'2026-12-16').coins,370)
assert.equal(adCredit(wallet,'2026-12-17').coins,390)
const jan=walletFor('2027-01-01',buyOrEquip(wallet,'comet'))
assert.equal(jan.pass,false)
assert.equal(jan.equipped.trail,'comet')
assert.equal(jan.xp,0)
assert.equal(jan.coins,370)
console.log('Venues, shop, pass and reward cap OK')