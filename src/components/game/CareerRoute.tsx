import type {CareerStage} from '@/lib/career';
export default function CareerRoute({stages,total}:{stages:CareerStage[];total:number}) {
 return <ol aria-label="Kariyer rotası" className="grid grid-cols-2 sm:grid-cols-3 gap-2">
  {Array.from({length:total},(_,index)=>{const stage=stages[index];return <li key={index} className="relative min-w-0">
   {index>0&&<span aria-hidden="true" className={`absolute -left-2 top-1/2 text-neon-cyan text-xs ${index%2===0?'hidden':'block'} ${index%3===0?'sm:hidden':'sm:block'}`}>→</span>}
   <div className={`w-full min-h-24 rounded-xl border p-3 text-center ${stage?'border-neon-green/30 bg-neon-green/5':'border-dashed border-pitch-border bg-pitch-dark'}`}>
    <span className="block text-[10px] text-zinc-500 mb-1">{index+1}. kulüp dönemi</span><strong className={`block break-words text-sm ${stage?'text-white':'text-zinc-500'}`}>{stage?.club||'?'}</strong>
    {stage&&<><span className="block text-xs text-zinc-400 mt-1">{stage.startYear}–{stage.endYear ?? 'devam'}</span>{stage.loan&&<span className="block text-xs text-neon-cyan">Kiralık</span>}</>}
   </div>
  </li>;})}
 </ol>;
}
