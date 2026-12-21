export type State = { levels:number[], muted:boolean[] };
export const names = ['Φωνή','Μπάσο','Τύμπανα','Πλήκτρα'];
export const initial:State = {levels:[7,5,4,3],muted:[false,false,false,false]};
export const sum = (s:State) => s.levels.reduce((n,x,i)=>n+(s.muted[i]?0:x),0);
export const valid = (s:State) => Array.isArray(s?.levels) && s.levels.length===4 &&
  s.levels.every(n=>Number.isInteger(n) && n>=0 && n<=10) &&
  Array.isArray(s.muted) && s.muted.length===4 && s.muted.every(v=>typeof v==='boolean');
