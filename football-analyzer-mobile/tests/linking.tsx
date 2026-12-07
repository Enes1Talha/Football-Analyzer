export const createURL=(path:string,{queryParams}:{queryParams:Record<string,string>})=>`uzat://${path}?${new URLSearchParams(queryParams)}`;
