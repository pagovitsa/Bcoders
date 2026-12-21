// Exhaustively compare the shared state guards with independent finite sets.
import {build} from "esbuild";
import assert from "node:assert/strict";
import {fileURLToPath} from "node:url";

async function load(file) {
  const {outputFiles} = await build({entryPoints:[fileURLToPath(new URL("../common/"+file+".ts",import.meta.url))], bundle:true,format:"esm",write:false});
  return import("data:text/javascript;base64,"+Buffer.from(outputFiles[0].contents).toString("base64"));
}
function* tuples(domains, values=[]) {
  if(!domains.length){ yield values;return; }
  for(const n of domains[0]) yield* tuples(domains.slice(1),[...values,n]);
}
const range=(start,end)=>Array.from({length:end-start+1},(_,i)=>i+start);
const cargo=await load("cargo"),cut=await load("cut"),grove=await load("grove");
for(const module of [cargo,cut,grove]){
  assert(module.valid(module.initial));
  for(const bad of [{},null,[],[1],true,"bad",0]) assert(!module.valid(bad));
}
let loads=0, tests=0;
for(const qty of tuples([range(-1,8),range(-1,6),range(-1,7),range(-1,5)])){
  const [a,b,c,d]=qty, mass=a*8+b*18+c*5+d*23;
  const valid=Math.min(...qty)>=0 && a<=7 && b<=5 && c<=6 && d<=4 && mass<=120 && a+b+c+d<=10;
  assert.equal(cargo.valid({qty}),valid);
  assert.equal(cargo.weight({qty}),mass);
  if(valid) loads++;
  tests++;
}
let edits=0,orders=0;
for(const order of tuples(Array(4).fill(range(0,3)))){
  const possible=new Set(order).size===4;
  assert.equal(cut.valid({order,secs:[2,5,10,8]}),possible);
  if(possible) orders++;
}
for(const secs of tuples(Array(4).fill(range(1,11)))){
  const valid=Math.min(...secs)>=2 && Math.max(...secs)<=10;
  assert.equal(cut.valid({order:[0,1,2,3],secs}),valid);
  if(valid && cut.total({secs})===20) edits++;
}
assert.equal(orders,24);
assert.equal(edits,375);
let combinations=0;
for(const [light,gap] of tuples([[0,1,2],[0,7,14]])){
  const ids=[0,1,2,3,4,5].filter(i=>[true,i<=2,i>=3][light] && [5,9,7,14,7,21][i]>=gap);
  assert.deepEqual(grove.visible({light,gap}),ids);
  for(let mask=0;mask<64;mask++){
    const picks=range(0,5).filter(i=>mask&(1<<i));
    assert.equal(grove.valid({light,gap,picks}),picks.length<=3);
    if(picks.length<=3) combinations++;
  }
}
assert(!grove.valid({light:0,gap:0,picks:[1,1]}));
assert(!cargo.valid({qty:[.5,0,0,0]}));
assert(!cut.valid({order:[0,1,2,3],secs:[5,5,5,5.5]}));
console.log(JSON.stringify({loads,tests,orders,edits,combinations}));
