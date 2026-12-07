export async function rpc<T>(name:string,args?:Record<string,unknown>):Promise<T>{return (globalThis as any).rpcMock(name,args);}
