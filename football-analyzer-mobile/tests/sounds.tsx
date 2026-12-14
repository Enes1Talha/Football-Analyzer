export const ImpactFeedbackStyle={Light:'light'};
export const calls:string[]=[];
export const impactAsync=async()=>{calls.push('haptic');};
export const setAudioModeAsync=async()=>{};
export const createAudioPlayer=()=>({seekTo:async()=>{},play(){calls.push('play');},remove(){}});
