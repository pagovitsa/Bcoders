export const comparison=Object.freeze({metric:'Επιβεβαίωση πρόσθετης λειτουργίας σε όλα τα πλάτη',delta:1,epsilon:0})
// The bonus is binary, measured by the offline runner. Identity, self-scores and array position are irrelevant.
export function compare(evidence){
 if(evidence.length!==2||evidence.some(e=>!e?.attempt)||evidence[0].attempt===evidence[1].attempt)throw Error('comparison-incomplete')
 const valid=evidence.filter(e=>e.eligible)
 if(!valid.length)return {hold:'Καμία υποψηφιότητα δεν πέρασε τις υποχρεωτικές δοκιμές.'}
 let reason='Μόνο μία έκδοση πέρασε όλες τις υποχρεωτικές δοκιμές.'
 let eligible=valid
 if(valid.length===2){
  const best=Math.max(...valid.map(e=>e.benefit))
  const gain=best-Math.min(...valid.map(e=>e.benefit))
  const {delta,epsilon}=comparison
  if(gain>=delta){
   eligible=valid.filter(e=>best-e.benefit<=epsilon)
   reason='Μόνο μία έκδοση έδειξε το πρόσθετο αποτέλεσμα σε όλα τα πλάτη.'
  }else{
   reason='Δεν τεκμηριώνεται νικητής στην ποιότητα ή στην καινοτομία. Ισοβαθμία, προτεραιότητα στο μικρότερο αρχείο και μετά σε σταθερό αποτύπωμα.'
  }
 }
 const winner=eligible.toSorted((a,b)=>a.bytes-b.bytes||a.source.localeCompare(b.source))[0]
 return {winner:winner.source,reason,metric:comparison}
}
