export const names = ["Φρούτα", "Βιβλία", "Υφάσματα", "Κεραμικά"];
export const kg = [8,18,5,23];
export const stock = [7,5,6,4];
export type State = { qty: number[] };
export const initial: State = { qty:[0,0,0,0] };
export const count = (s: State) => s.qty.reduce((n,q) => n + q,0);
export const weight = (s: State) => s.qty.reduce((n,q,i) => n + q*kg[i],0);
export function valid(s: State) {
  return Array.isArray(s?.qty) && s.qty.length===4 &&
    s.qty.every((q,i) => Number.isInteger(q) && q>=0 && q<=stock[i]) &&
    count(s)<=10 && weight(s)<=120;
}
