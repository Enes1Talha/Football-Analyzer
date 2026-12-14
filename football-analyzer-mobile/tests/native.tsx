export const Modal='Modal',View='View',Text='Text',Pressable='Pressable',TextInput='TextInput',Image='Image',ScrollView='ScrollView';
export const StyleSheet={create:(styles:unknown)=>styles};
export const Keyboard={dismiss:()=>{},addListener:()=>({remove(){}})};
export const useWindowDimensions=()=>({width:390,height:844,scale:3,fontScale:1});
export const Linking={openURL:async()=>{}};
export const Share={share:async()=>{}};
export const AppState={currentState:'active',addEventListener:()=>({remove(){}})};
export const Alert={alert:(_title:string,_message:string,actions:unknown)=>{(globalThis as any).alertActions=actions;}};

export const Switch='Switch';
