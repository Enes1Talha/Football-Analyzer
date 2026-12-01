"use client";
import {useEffect,useRef} from 'react';

export default function AnswerFeedback({title='Yanlış cevap.',message,onRetry,disabled=false,id}:{title?:string;message:string;onRetry?:()=>void;disabled?:boolean;id?:string}) {
 const notice=useRef<HTMLDivElement>(null);
 useEffect(()=>{notice.current?.scrollIntoView({block:'nearest',behavior:'auto'});},[title,message]);
 return <div ref={notice} id={id} role="alert" className="answer-feedback rounded-lg border p-4">
  <p className="neon-text-red font-bold"><span aria-hidden="true">✕ </span>{title}</p>
  <p className="mt-1 text-sm text-red-100">{message}</p>
  {onRetry&&<button type="button" disabled={disabled} className="mt-3 min-h-11 rounded-lg border border-neon-red/60 px-4 text-sm font-bold text-red-100 disabled:opacity-40" onClick={onRetry}>Tekrar dene</button>}
 </div>;
}
