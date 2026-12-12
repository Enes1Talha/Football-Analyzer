import {howToPlay,type HowKind,type HowMode} from '@/lib/how-to-play';

export default function HowToPlay({kind,mode}:{kind:HowKind;mode:HowMode}) {
 const guide=howToPlay[mode][kind];
 return <details className="how-to-play rounded-xl border border-pitch-border bg-pitch-dark px-4 text-sm">
  <summary className="flex cursor-pointer items-center gap-1 py-2 text-neon-cyan">ⓘ Nasıl oynanır?</summary>
  <ol className="list-decimal space-y-1 pb-3 pl-5 text-zinc-300">{guide.steps.map(step=><li key={step}>{step}</li>)}</ol>
  <p className="pb-4 text-xs text-zinc-400"><span className="text-neon-green">Örnek:</span> {guide.example}</p>
 </details>;
}
