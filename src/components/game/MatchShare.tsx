'use client';
import {useEffect,useState} from 'react';
import {matchPoster,type PosterProps} from '@/lib/match-poster';

export default function MatchShare(props:PosterProps & {username:string}) {
  return <PosterShare svg={matchPoster(props,props.username)}/>
}

export function PosterShare({svg}:{svg:string}){
  const [open,setOpen]=useState(false);
  const [file,setFile]=useState<File>();
  const [error,setError]=useState('');

  const src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  useEffect(()=>{
    if(!open)return;
    let active=true;
    const image=new Image();
    const fail=()=>{if(active)setError('Görsel hazırlanamadı. Tekrar dene.')};
    image.onerror=fail;
    image.onload=()=>{
      if(!active)return;
      const c=document.createElement('canvas');
      c.width=1080;c.height=1920;
      const ctx=c.getContext('2d');
      if(!ctx)return fail();
      ctx.drawImage(image,0,0);
      c.toBlob(b=>{
        if(!b)return fail();
        if(active)setFile(new File([b],'uzat-mac.png',{type:'image/png'}));
      });
    };
    image.src=src;
    return ()=>{active=false;};
  },[src,open]);
  async function share(){
    if(!file)return;
    const files=[file];
    try {
      if(navigator.canShare?.({files}))return await navigator.share({files});
      const a=document.createElement('a');
      a.href=URL.createObjectURL(file);a.download=file.name;a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    }catch(e){if((e as Error).name!=='AbortError')setError('Paylaşılamadı. Tekrar dene.');}
  }
  return <div className="text-center space-y-3">
    <button className="text-neon-cyan py-2" aria-expanded={open} onClick={()=>{setError('');setFile(undefined);setOpen(!open)}}>{open?'Önizlemeyi kapat':'Maç sonucunu paylaş'}</button>
    {open&&<><img src={src} alt="Maç sonucu paylaşım kartı" className="mx-auto w-56 max-w-full rounded-xl"/>
      <button className="px-5 py-3 rounded-lg font-bold bg-neon-green text-black disabled:opacity-50" disabled={!file} onClick={share}>{!file?'Hazırlanıyor…':navigator.canShare?.({files:[file]})?'Görseli paylaş':'Görseli indir'}</button>
      {error&&<p role="alert">{error}</p>}</>}
  </div>;
}
