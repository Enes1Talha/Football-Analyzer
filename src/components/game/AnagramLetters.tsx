export default function AnagramLetters({puzzle, tiles = false}:{puzzle?:string|null;tiles?:boolean}) {
  const parts = (puzzle || '').split('/');
  return <div className="flex flex-wrap justify-center items-center gap-2 py-3 text-neon-green font-bold" aria-label={parts.join(' / ')}>
    {parts.map((part,i) => <span key={i} className="inline-flex items-center gap-1">
      {i > 0 && <span className="mr-1 text-neon-cyan">/</span>}
      {tiles ? <span className="inline-flex gap-[0.12em]" style={{fontSize:`min(1.5rem, ${34/part.length}vw)`}}>
        {part.split('').map((letter,index)=><span key={index} className="flex h-[2em] w-[1.6em] items-center justify-center rounded-md border border-neon-green/40 bg-neon-green/5 font-black">{letter}</span>)}
      </span> : <span className="whitespace-nowrap tracking-widest" style={{fontSize:`min(1.75rem, ${65/part.length}vw)`}}>{part}</span>}
    </span>)}
  </div>;
}
