import routes from './career-trails.json'
import words from './solo-anagrams.json'
import {displayWord} from './anagram-display'
import comparisons from './more-less-questions.json'

export const kinds=['Karışık Harfler','Hangisi Daha Fazla?','Kariyer Rotası']
export function zoneKind(i:number){
 return i<0?1:Math.floor(i/5)
}
export type Question={kind:number;prompt:string;options:string[];correct:number;detail:string}
export const levels=[
 {label:'Çaylak',chance:.46,delay:5100},
 {label:'Pro',chance:.68,delay:3250},
 {label:'Efsane',chance:.86,delay:1850}
]

type Roll=()=>number
function sample<T>(list:T[],random:Roll){return list[Math.floor(random()*list.length)]}
function shuffle<T>(items:T[],random:Roll){
 const a=items.slice()
 for(let i=a.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1))
  ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
function signature(s:string){
 return Array.from(s.toLocaleUpperCase('tr-TR').normalize('NFD').replace(/[^A-Z]/g,'')).sort().join('')
}
function scramble(word:string,random:Roll){
 const parts=word.split(/\s+/)
 return parts.map(part=>{
  const shuffled=shuffle(Array.from(part),random).join('')
  if(shuffled!==part)return shuffled
  return part.slice(1)+part.slice(0,1)
 }).join(' / ')
}
function playerQuiz(kind:number,prompt:string,answer:string,pool:string[],detail:string,random:Roll):Question{
 const alternatives=shuffle(Array.from(new Set(pool.filter(p=>p!==answer))),random).slice(0,2)
 const options=shuffle([answer,...alternatives],random)
 return {kind,prompt,options,correct:options.indexOf(answer),detail}
}
export function questionFor(index:number,seen:string[],kind=zoneKind(index),random:Roll=Math.random,hard=false):Question{
 if(kind===0){
  const word=sample(words.filter(w=>(!hard||w.difficulty==='hard')&&!seen.includes('w:'+w.word)),random)
  seen.push('w:'+word.word)
  const text=displayWord(word.word)
  return playerQuiz(kind,scramble(text,random),word.playerName,
   words.filter(w=>w.difficulty===word.difficulty&&signature(w.word)!==signature(word.word)).map(w=>w.playerName),
   text+' · '+word.playerName,random)
 }
 if(kind===2){
  const route=sample(routes.filter(r=>!seen.includes('r:'+r.id)),random)
  seen.push('r:'+route.id)
  const stages=route.stages
  const count=Math.min(hard?3:4,stages.length)
  const start=Math.floor(random()*(stages.length-count+1))
  const prompt=stages.slice(start,start+count).map(s=>s.club).join(' → ')
  return playerQuiz(kind,prompt,route.playerName,
   routes.filter(r=>!r.stages.map(s=>s.club).join(' → ').includes(prompt)).map(r=>r.playerName),
   route.playerName,random)
 }
 const available=comparisons.filter(q=>!seen.includes(q.id))
 const tie=!hard&&random()<.05
 const pool=available.filter(q=>hard?Math.abs(q.valueA-q.valueB)<=2&&q.valueA!==q.valueB:(q.correctAnswer==='equal')===tie)
 const q=sample(pool.length?pool:available.length?available:comparisons,random)
 seen.push(q.id)
 return {kind,prompt:q.prompt,options:[q.playerA,q.playerB,'Eşit'],
  correct:['A','B','equal'].indexOf(q.correctAnswer),
  detail:q.playerA+' '+q.valueA+' · '+q.playerB+' '+q.valueB+' '+q.unit}
}

export const blankRecord={matches:0,wins:0,goals:0,streak:0,best:0,hard:0}
export type RecordBook=typeof blankRecord
export function complete(record:RecordBook,win:boolean,goal:boolean,level:number){
 const streak=win?record.streak+1:0
 return {matches:record.matches+1,wins:record.wins+Number(win),goals:record.goals+Number(win&&goal),
  streak,best:Math.max(record.best,streak),hard:record.hard+Number(win&&level===2)}
}
export function awards(r:RecordBook){
 return [
  {name:'İlk zafer',count:r.wins,needed:1,prize:'Yıldızlı bayrak'},
  {name:'Kale avcısı',count:r.goals,needed:2,prize:'Alevli şut'},
  {name:'Seri ustası',count:r.best,needed:3,prize:'Altın direkler'},
  {name:'Efsane avcısı',count:r.hard,needed:5,prize:'Şampiyon çerçevesi'}
 ]
}