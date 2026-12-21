export type State = { ids:number[] };
export const initial:State = {ids:[0,2]};
export const names = ['Τρένο για το λιμάνι','Η αυλή γίνεται σκηνή','Κήποι στις ταράτσες','Μια νύχτα στο ωδείο','Άνεμος στο πέλαγος'];
export const topics = ['Πόλη','Τέχνη','Πόλη','Τέχνη','Φύση'];
export const sizes = [5,4,3,2,4];
export const sum = (s:State) => s.ids.reduce((n,i)=>n+sizes[i],0);
export const valid = (s:State) => Array.isArray(s?.ids) && s.ids.length<=3 && new Set(s.ids).size===s.ids.length &&
  s.ids.every(i=>Number.isInteger(i) && i>=0 && i<5) && sum(s)<=11;
