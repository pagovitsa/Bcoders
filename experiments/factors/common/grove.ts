export const names = ["Καλαθέα","Κέντια","Πόθος","Αλόη","Πιλέα","Κάκτος"];
export const days = [5,9,7,14,7,21];
export const prices = [18,32,12,15,16,9];
// light is 0 for all, 1 for low and 2 for high. gap is minimum days.
export type State = { light: number, gap: number, picks: number[] };
export const initial: State = { light:0,gap:0,picks:[] };
export const total = (s: State) => s.picks.reduce((n,i)=>n+prices[i],0);
export const visible = (s: State) => names.map((_,i)=>i).filter(i =>
  (!s.light || s.light===(i<3?1:2)) && days[i]>=s.gap);
export function valid(s: State) {
  return [0,1,2].includes(s?.light) && [0,7,14].includes(s.gap) &&
    Array.isArray(s.picks) && s.picks.length<=3 && s.picks.length===new Set(s.picks).size &&
    s.picks.every(i=>Number.isInteger(i) && i>=0 && i<6);
}
