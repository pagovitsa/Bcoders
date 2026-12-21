export type State = { path:number[] };
export const initial: State = {path:[0]};
export const blocked = [5,7];
export const values = [0,0,0,4,0,0,5,0,2,0,0,6];
export const sum = (s:State) => [...new Set(s.path)].reduce((n,i)=>n+values[i],0);
export const left = (s:State) => 13-s.path.length;
export const near = (a:number,b:number) => Number.isInteger(b) && b>=0 && b<12 && !blocked.includes(b) &&
  (Math.abs(a-b)===4 || (Math.abs(a-b)===1 && Math.floor(a/4)===Math.floor(b/4)));
export const valid = (s:State) => Array.isArray(s?.path) && s.path[0]===0 &&
  left(s)>=0 && s.path.slice(1).every((n,i)=>near(s.path[i],n));
