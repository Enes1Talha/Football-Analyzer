'use client';
import {useEffect,useState} from 'react';
import {defaults,effects,preferences,settingsKey,type Effect} from '@/lib/achievements';

let config=defaults;
let audio:AudioContext|undefined;
const samples=new Map<Effect,Promise<AudioBuffer>>();
function unlock(){
 if(!config.sound||!window.AudioContext)return;
 try {
  audio??=new AudioContext();
  if(audio.state!=='running')void audio.resume().catch(()=>{});
  for(const key of effects){
   if(samples.has(key))continue;
   const task=fetch('/uzat-sounds/'+key+'.wav').then(r=>r.arrayBuffer()).then(data=>audio!.decodeAudioData(data));
   samples.set(key,task);
   void task.catch(()=>samples.delete(key));
  }
 } catch {/* Audio may be restricted by the browser. */}
}
export function useEffects(){
 useEffect(()=>{
  try{config=preferences(localStorage.getItem(settingsKey));}catch{}
  window.addEventListener('pointerup',unlock);
  window.addEventListener('keydown',unlock);
  return ()=>{window.removeEventListener('pointerup',unlock);window.removeEventListener('keydown',unlock);};
 },[]);
}
export function playEffect(key:Effect){
 if(document.hidden)return;
 if(key==='bad'&&config.vibration)navigator.vibrate?.(45);
 if(!config.sound||!audio||audio.state!=='running')return;
 const at=performance.now();
 void samples.get(key)?.then(buffer=>{
  if(!audio||!config.sound||document.hidden||performance.now()-at>400)return;
  const node=audio.createBufferSource();
  node.buffer=buffer;
  node.connect(audio.destination);
  node.start();
 }).catch(()=>{});
}
export function useTick(n:number){
 useEffect(()=>{if(n>=1&&n<=3)playEffect('tick');},[n]);
}
export function EffectsSettings(){
 const [current,setCurrent]=useState(config);
 const [vibrates,setVibrates]=useState(false);
 useEffect(()=>{setCurrent(config);setVibrates(!!navigator.vibrate);},[]);
 function toggle(field:keyof typeof defaults){
  config={...config,[field]:!config[field]};
  setCurrent(config);
  try{localStorage.setItem(settingsKey,JSON.stringify(config));}catch{}
  if(field==='sound'&&config.sound){unlock();playEffect('good');}
  if(field==='vibration'&&config.vibration)navigator.vibrate?.(45);
 }
 return <details className="text-sm text-zinc-300"><summary className="cursor-pointer py-2">Ses ve titreşim</summary>
   {(['sound','vibration'] as const).map(k=><label key={k} className="flex items-center justify-between gap-2 min-h-11">
    {k==='sound'?'Oyun sesleri':vibrates?'Yanlış cevapta titreşim':'Bu tarayıcı titreşimi desteklemiyor'}
    <input className="accent-neon-green w-5 h-5" type="checkbox" disabled={k==='vibration'&&!vibrates} checked={current[k]&&(k==='sound'||vibrates)} onChange={()=>toggle(k)}/>
   </label>)}
 </details>;
}
