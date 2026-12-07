export const saved=new Map<string,string>();
export default {getItem:async(key:string)=>saved.get(key)||null,setItem:async(key:string,value:string)=>{saved.set(key,value);}};
