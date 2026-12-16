export type Side = 1 | 2
export const rounds = 15
export const initial = [0,0,0,0,0, 1,0,0,0,2, 0,0,0,0,0]
export const zones = ['Sol köşe','Sol kanat','Üst kanat','Sağ kanat','Sağ köşe',
 'Yeşil kale','Sol ceza alanı','Orta saha','Sağ ceza alanı','Mavi kale',
 'Sol alt köşe','Sol alt kanat','Alt kanat','Sağ alt kanat','Sağ alt köşe']

export function score(board:number[],side:Side) {
 return board.filter(owner=>owner===side).length
}
// Only territory connected to the home goal can launch an attack.
export function fronts(board:number[],side:Side) {
 const edge=new Map<number,number[]>()
 const home=initial.indexOf(side)
 if(board[home]!==side)return edge
 const connected=new Set([home])

 connected.forEach(i=>{
  board.forEach((owner,j)=>{
   if(Math.abs(i%5-j%5)+Math.abs(Math.floor(i/5)-Math.floor(j/5))!==1)return
   if(owner===side)connected.add(j)
   else edge.set(j,[...(edge.get(j)??[]),i])
  })
 })
 return edge
}
export function targets(board:number[],side:Side) {
 return Array.from(fronts(board,side).keys()).sort((a,b)=>a-b)
}
export function chooseBotTarget(board:number[],level=1,random=Math.random) {
 const choices=targets(board,2)
 const goal=initial.indexOf(1)
 if(choices.includes(goal))return goal
 if(level===2){
  const danger=choices.filter(i=>board[i]===1&&[4,8,14].includes(i))
  if(danger.length)return danger[0]
  const value=(i:number)=>(board[i]===1?4:0)-i%5-Math.abs(Math.floor(i/5)-1)*2
  return choices.reduce((best,i)=>value(i)>value(best)?i:best)
 }
 if(level===0)return choices[Math.floor(random()*choices.length)]
 const attacks=choices.filter(i=>board[i]===1)
 const pool=attacks.length&&random()<.7 ? attacks : choices
 return pool[Math.floor(random()*pool.length)]
}
export function turnSide(round:number,starter:Side):Side{
 return round%2?starter:starter===1?2:1
}
export function isGoalTaken(board:number[]){
 return board[5]===2||board[9]===1
}
export function resolve(board:number[],round:number,index:number,first:Side|null,starter:Side=1) {
 const next=board.slice()
 if(round>rounds)return {next,winner:first}
 const attacker=turnSide(round,starter)
 if(first && targets(board,attacker).includes(index) &&
    (first===attacker || targets(board,first).includes(index)))next[index]=first
 const lead=score(next,1)-score(next,2)
 const winner:Side|null=next[5]===2?2:next[9]===1?1:
  round===rounds&&lead!==0 ? (lead>0?1:2) : null
 return {next,winner}
}



// Both players get the same first three options. Opposite squares share a category.
export function fieldLayout(random=Math.random){
 const roll=()=>Math.floor(random()*3)
 const first=[0,1,2]
 for(let i=2;i>0;i--){
  const j=Math.floor(random()*(i+1))
  ;[first[i],first[j]]=[first[j],first[i]]
 }
 const center=roll()
 const extras=[(center+1)%3,(center+2)%3]
 if(random()<.5)extras.reverse()
 const middle=[center,...extras]
 const offset=roll()
 const half=[first[0],middle[offset],middle[(offset+1)%3],middle[(offset+2)%3],first[1],-1,first[2]]
 return [...half,center,...half.slice().reverse()]
}

export function matchRandom(key:string){
 let n=2166136261
 for(let i=0;i<key.length;i++)n=Math.imul(n^key.charCodeAt(i),16777619)
 return ()=>{
  n=(Math.imul(n,1664525)+1013904223)>>>0
  return n/4294967296
 }
}
export function dayKey(now=new Date()){
 return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).format(now)
}