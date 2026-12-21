export const names = ["Φάρος","Κύμα","Βάρκα","Νύχτα"];
export type State = { order: number[], secs: number[] };
export const initial: State = { order:[0,1,2,3], secs:[6,4,8,5] };
export const total = (s: State) => s.secs.reduce((n,t) => n+t,0);
export function valid(s: State) {
  return Array.isArray(s?.order) && s.order.length===4 && initial.order.every(i=>s.order.includes(i)) &&
    Array.isArray(s.secs) && s.secs.length===4 && s.secs.every(t => Number.isInteger(t) && t>=2 && t<=10);
}
