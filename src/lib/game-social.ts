import type {RoomState} from './game-room-state';

export const challengeGames = {
  clubs:'İki Kulüp, Bir İsim', anagram:'Karışık Harfler · Orta',
  career:'Kariyer Rotası', more_less:'Hangisi Daha Fazla?'
};
export type ChallengeKind=keyof typeof challengeGames;
export type SocialAction='add_friend'|'accept_friend'|'reject_friend'|'withdraw_friend'|'remove_friend'|'poll'|'show'|'hide'|'away'|'send'|'accept'|'decline'|'cancel';
export interface SocialData {
  online:{id:string;name:string}[];
  contacts?:{id:string;name:string;status:'friends'|'received'|'sent'}[];
  visible:boolean;
  invite?:{id:string;name:string;mine:boolean;kind:ChallengeKind;seconds:number}|null;
  note?:string|null;
  room?:RoomState;
}
export interface SocialView extends SocialData {busy:boolean;open:boolean}
export const initialView:SocialView={online:[],visible:true,busy:false,open:false};
export type Request=(params:{p_action:SocialAction;p_id?:string;p_kind?:ChallengeKind;p_username?:string})=>Promise<SocialData>;

export function friendLists({online,contacts=[]}:SocialData){
  const ids=new Set(online.map(p=>p.id));
  const friends=contacts.filter(p=>p.status==='friends');
  const friendIds=new Set(friends.map(p=>p.id));
  return {
    received:contacts.filter(p=>p.status==='received'),
    sent:contacts.filter(p=>p.status==='sent'),
    friends:friends.map(p=>({...p,online:ids.has(p.id)})).sort((a,b)=>Number(b.online)-Number(a.online)),
    others:online.filter(p=>!friendIds.has(p.id))
  };
}

// Slow poll responses cannot overwrite an action.
export function socialController(request:Request, render:(state:SocialView)=>void, enter:(room:RoomState)=>void){
  let view=initialView, stopped=false, paused=false, polling=false, version=0;
  let timer:ReturnType<typeof setTimeout>|undefined;
  function patch(changes:Partial<SocialView>){
    view={...view,...changes};
    if(!stopped)render(view);
  }
  async function run(action:SocialAction='poll',id?:string,kind?:ChallengeKind,username?:string){
    if(stopped||paused||view.busy||action==='poll'&&polling)return;
    clearTimeout(timer);
    const current=++version;
    polling=true;
    if(action!=='poll')patch({busy:true,note:null});
    try{
      const result=await request({p_action:action,p_id:id,p_kind:kind,p_username:username});
      if(stopped||current!==version)return;
      if(result.room){enter(result.room);return;}
      const previous=view.invite;
      const ended=previous&&!result.invite&&action==='poll';
      patch({...result,invite:result.invite??null,
        open:!!result.invite||view.open,
        note:result.note||(ended?'Davet sona erdi.':action==='poll'&&!result.invite?view.note:null)});
    }catch(e){
      if(current===version)patch({...(action==='poll'?{online:[],invite:null}:{}),note:(e as Error)?.message||'Bağlantı kurulamadı.'});
    }finally{
      if(!stopped&&current===version){
        polling=false;
        patch({busy:false});
        if(!paused)timer=setTimeout(()=>void run(),view.invite?2000:view.open?4500:view.visible?8000:30000);
      }
    }
  }
  function pause(value:boolean){
    if(stopped||paused===value)return;
    paused=value;
    if(value){
      clearTimeout(timer);
      if(!view.busy&&!view.invite)void request({p_action:'away'}).catch(()=>{});
    }else void run();
  }
  return {run,pause,open(){patch({open:true,note:null});void run();},
    close(){if(!view.invite&&!view.busy)patch({open:false,note:null});},
    stop(){stopped=true;clearTimeout(timer);if(!paused)void request({p_action:'away'}).catch(()=>{});}};
}

export interface Discovery {total?:number;sample?:number;picks?:number;bonus?:number}
export function discoveryText(d:Discovery|null){
  if(!d)return '';
  if(d.total!==undefined)return '💎 '+d.total+' keşif puanı';
  if(!d.sample||d.sample<10)return '';
  const count=d.picks||0;
  const ratio=count===0?'İlk sen buldun!':d.sample+' kişiden '+count+' kişi bu ismi seçti.';
  return (d.bonus?'💎 Nadir cevap! +10 keşif puanı · ':'')+ratio;
}
export const discoveryHelp='İki Kulüp’te en az 10 farklı oyuncunun ilk doğru cevabı sayılır. En fazla %10’un seçtiği bir isim, o eşleşmede sana bir kez +10 keşif puanı verir. Günlük yarış ve arkadaş maçlarında kazanılır. Lig puanını etkilemez.';
