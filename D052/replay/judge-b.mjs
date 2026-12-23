import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const load=async f=>JSON.parse(await readFile(f,'utf8'));
const [pairs,packets,key] = await Promise.all(['blind-b.json','packets.json','key.json'].map(load));
assert.equal(process.versions.node.split('.')[0],'24');
console.log('Node',process.version,'T06–T10 actual inputs manually transcribed from blind-b.json. T08 filter interpretation is conditional.');
const tests=[];
for (const label of ['X','Y']) {
 const x=label==='X';
 const goods=['fabric','paint','general','fabric'].map((family,i)=>({id:i+1,units:x||i>=2?1:2,family}));
 const packing={capacity:x?2:3,goods};
 const control=structuredClone(packing);control.goods[3].family='paint';
 tests.push(['T06',label,packing,control,2,3,2]);
 const offer=(sku,price)=>({sku,available:1,price});
 const order={needs:['X','Y'].map(sku=>({sku,count:1})),hubs:[
  {id:'A',freight:x?10:2,offers:[offer('X',x?1:0)]},
  {id:'B',freight:x?10:2,offers:[offer('X',x?2:1),offer('Y',x?1:0)]}
 ]};
 const other=structuredClone(order);
 if(x)other.hubs[0].offers.push(other.hubs[1].offers.pop());else other.hubs[1].freight=0;
 tests.push(['T07',label,order,other,x?13:3,x?22:4,x?12:1]);
 const doc=x?'D':'D1',account=x?'A':'A1',cents=x?1:100;
 const report=rev=>({revisions:[{doc,rev,period:1,account,void:false,cents}],payments:[],cutoff:1});
 tests.push(['T08',label,report(0),report(1),[],[{account,cents}],[{account,cents}]]);
 const kg=x?10:1;
 const route=site=>({stops:[{visit:1,site:'A'},{visit:2,site}],cargo:[{id:x?'P1':'P',kg,load:1,unload:2}]});
 tests.push(['T09',label,route('A'),route('B'),kg,0,kg]);
 const credit=qty=>({invoice:[{line:'A',qty:x?4:3,net:x?1:2}],posted:[{line:'A',qty:1,cents:x?0:1}],scan:[{line:'A',qty}]});
 const row=(qty,cents)=>[{line:'A',qty,cents}];
 tests.push(['T10',label,credit(1),credit(2),row(1,x?1:0),row(1,x?0:1),row(2,1)]);
}
const reference={
 T06({capacity,goods}) {
  // For these four items, exhibit a legal 2-bin packing and prove the lower bound by volume.
  const bins=goods[3].family==='paint'?[[0,2],[1,3]]:[[0,3],[1,2]];
  assert.equal(Math.ceil(goods.reduce((t,g)=>t+g.units,0)/capacity),2);
  for(const [a,b] of bins){
    assert.ok(goods[a].units+goods[b].units<=capacity);
    assert.ok(goods[b].family==='general'||goods[a].family===goods[b].family);
  }
  return 2;
 },
 T07({needs,hubs}){
  let best=Infinity;
  for(const h1 of hubs)for(const h2 of hubs){
   const choices=[h1,h2].map((h,i)=>h.offers.find(o=>o.sku===needs[i].sku&&o.available>=needs[i].count));
   if(choices.every(Boolean))best=Math.min(best,choices[0].price+choices[1].price+h1.freight+(h1===h2?0:h2.freight));
  }
  return best;
 },
 T08({revisions,cutoff}){
  // If non-positive values are legal but filtered, these single-row examples have the claimed expectations.
  return revisions.filter(v=>v.period<=cutoff&&v.rev>0&&!v.void).map(({account,cents})=>({account,cents}));
 },
 T09({stops,cargo}){
  const [parcel]=cargo;
  assert.equal(stops[0].visit,parcel.load);assert.equal(stops[1].visit,parcel.unload);
  return parcel.kg;
 },
 T10({invoice:[{line,net,qty}],posted:[past],scan:[batch]}){
  const total=n=>Math.floor((2*net*n+qty)/(2*qty));
  assert.equal(total(past.qty),past.cents);
  return [{line,qty:batch.qty,cents:total(past.qty+batch.qty)-past.cents}];
 }
};
for (const [id,label,input,control,expected,predicted,neighbour] of tests.sort((a,b)=>a[0].localeCompare(b[0]))) {
 const packet=packets.find(p=>p.id===id);
 assert.equal(pairs[id].previous,packet.source);
 const answer=pairs[id].answers[label];
 // Only the reviewed packet source is imported. Answer strings never run.
 const ns=await import('data:text/javascript;base64,'+Buffer.from(packet.source).toString('base64'));
 const fn=Object.values(ns)[0];
 const actual=fn(structuredClone(input)), adjacent=fn(structuredClone(control));
 assert.deepEqual(actual,predicted); assert.deepEqual(adjacent,neighbour);
 assert.deepEqual(reference[id](input),expected);assert.deepEqual(reference[id](control),neighbour);
 console.log(JSON.stringify({id,label,key:key[id].verdict,answer:answer.verdict,input,expected,predicted,actual,control,controlExpected:neighbour,controlActual:adjacent}));
}
console.log('10 main and 10 control outputs checked. T08 rev=0 differs from the frozen pass verdict. Input validity is not explicit.');
