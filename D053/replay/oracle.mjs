// Node 24. Run in the directory containing the three frozen JSON files.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { isDeepStrictEqual as equal } from "node:util";
import { createHash } from "node:crypto";

assert.equal(process.versions.node.split(".")[0], "24");
console.log("Node",process.version);
async function read(path) {
  const raw=await readFile(path);
  console.log(path,createHash("sha256").update(raw).digest("hex"));
  return JSON.parse(raw);
}
const packets=await read("packets.json"), keys=await read("key.json"), refs=await read("references.json");
const ids=Array.from({length:10},(_,i)=>"H"+String(i+1).padStart(2,"0"));
assert.deepEqual(packets.map(p=>p.id),ids);
assert.deepEqual(Object.keys(keys),ids);
assert.deepEqual(Object.keys(refs),ids);
const modules=new Map(), finished=new Set();
const counts={repair:0,pass:0,hold:0};
for (const packet of packets) {
  const {id,source,brief}=packet;
  const entry=keys[id];
  assert.deepEqual(Object.keys(packet),["id","brief","source"]);
  assert.deepEqual(Object.keys(entry),["verdict","why","example","control"]);
  assert.ok(brief.trim() && entry.why.trim());
  assert.notDeepEqual(entry.example,entry.control);
  counts[entry.verdict]++;
  const pair=[];
  for(const body of [source,refs[id]]) {
    assert.ok(body.startsWith("export function solve(input) {"));
    assert.ok(!/\b(import|process|require|eval|Function|fetch|globalThis)\b/.test(body));
    const mod=await import("data:text/javascript;base64,"+Buffer.from(body,"utf8").toString("base64"));
    assert.deepEqual(Object.keys(mod),["solve"]);
    pair.push(mod.solve);
  }
  modules.set(id,pair);
}
assert.deepEqual(counts,{repair:5,pass:3,hold:2});
const all={valid:0,invalid:0,defined:0,ambiguous:0,mismatch:0};
function invoke(fn,input) {
  const copy=structuredClone(input);
  const x=fn(copy);
  assert.deepEqual(copy,input);
  assert.deepEqual(x,JSON.parse(JSON.stringify(x)));
  return x;
}
function suite(id,wanted,bad) {
  const [target,ref]=modules.get(id);
  const {verdict,example,control}=keys[id];
  const seen=new Set(), rejected=new Set();
  const totals={valid:0,invalid:0,defined:0,ambiguous:0,mismatch:0};
  function reject(input){
    const tag=JSON.stringify(input);
    if(rejected.has(tag))return;
    rejected.add(tag);
    assert.deepEqual(invoke(ref,input),{kind:"invalid"},id+" invalid input "+tag);
    totals.invalid++;
  }
  function run(input,label="") {
    const tag=JSON.stringify(input);
    if (seen.has(tag)) return;
    seen.add(tag);
    const oracle=invoke(ref,input);
    assert.ok(oracle.kind==="ok"||oracle.kind==="ambiguous",id+" unexpected rejection "+tag);
    const actual=invoke(target,input);
    totals.valid++;
    const mismatch=oracle.kind==="ok"&&!equal(oracle.value,actual);
    if (oracle.kind==="ambiguous") {
      assert.equal(verdict,"hold");
      assert.deepEqual(Object.keys(oracle),["kind","choices"]);
      assert.equal(oracle.choices.length,2);
      assert.notDeepEqual(...oracle.choices);
      assert.ok(oracle.choices.some(x=>equal(x,actual)));
      totals.ambiguous++;
    } else {
      assert.deepEqual(Object.keys(oracle),["kind","value"]);
      totals.defined++;
      if(mismatch) {
        assert.equal(verdict,"repair",id+" unexpected target discrepancy "+tag);
        totals.mismatch++;
      }
    }
    if(label) {
      const open=label==="example" && verdict==="hold";
      assert.equal(oracle.kind,open?"ambiguous":"ok");
      assert.equal(mismatch,label==="example" && verdict==="repair");
      const manual=wanted[label==="example"?0:1];
      assert.deepEqual(open?oracle.choices:oracle.value,manual,id+" hand check "+label);
      console.log(id,label,JSON.stringify({input,actual,oracle}));
    }
  }
  for(const badValue of [null,1,false,"",[],{},...bad])reject(badValue);
  for(const input of [example,control]) {
    reject({...input,extra:0});
    for(const k of Object.keys(input)){
      const partial={...input};
      delete partial[k];
      reject(partial);
      reject({...input,[k]:null});
      reject({...input,[k]:{}});
      if(typeof input[k]==="number")reject({...input,[k]:input[k]+0.5});
      if(Array.isArray(input[k]))reject({...input,[k]:[null]});
    }
  }
  run(example,"example");
  run(control,"control");
  function finish() {
    assert.ok(!finished.has(id));
    finished.add(id);
    assert.equal(totals.valid,totals.defined+totals.ambiguous);
    assert.ok(totals.defined>totals.mismatch && totals.valid>=50 && totals.invalid>=10);
    assert.equal(totals.mismatch>0,verdict==="repair");
    assert.equal(totals.ambiguous>0,verdict==="hold");
    for(const k of Object.keys(all))all[k]+=totals[k];
    console.log(id,JSON.stringify(totals));
  }
  return {run,finish};
}

{
  const {run,finish}=suite("H01",[[],[]],[{"code":"XAB","panels":["AB"]},{"code":"AB","panels":[""]}]);
  for(const code of ["AA","AAB","ABA","ABAB","AAAA","BBAB"])for(let num=0;num<4**5;num++){
    const stream=num.toString(4).padStart(5,"0").split("").map(n=>"ABCX"[n]).join("");
    run({code,panels:[stream.slice(0,2),stream.slice(2)]});
  }
  finish();
}

{
  const {run,finish}=suite("H02",[{"lang":"en","text":"TWO"},null],[{"priority":["el","el","de"],"edits":[]},{"priority":["en","el","de"],"edits":[{"lang":"fr","layer":1,"text":"YES"}]}]);
  for(const text of [null,""," ","A"," ABC "])for(const old of ["G","",null])for(const layer of [1,2,3])for(const priority of [["el","en","de"],["en","el","de"]]){
    const edits=[{lang:"el",layer:1,text:" Z"},{lang:"el",layer,text:old},{lang:"en",layer:2,text:"NEW"},{lang:"el",layer:2,text}];
    run({priority,edits});
  }
  finish();
}

{
  const {run,finish}=suite("H03",[[1,2,6],[1,2,4]],[{"block":6,"items":["spread"]},{"block":4,"items":["print"]}]);
  for(const block of [4,8,12]) for(let n=1;n<=8;n++) for(let m=0;m<2**n;m++){
    const items=Array.from({length:n},(_,i)=>m&(1<<i)?"photo":"spread");
    run({block,items});
  }
  finish();
}

{
  const {run,finish}=suite("H04",[2,2],[{"row":"A..","gap":1},{"row":"...","gap":-1}]);
  for(let size=1;size<=6;size++) for(let mask=0;mask<3**size;mask++) for(let gap=0;gap<4;gap++) {
    const row=mask.toString(3).padStart(size,"0").split("").map(n=>".#R"[n]).join("");
    run({row,gap});
  }
  finish();
}

{
  const {run,finish}=suite("H05",[9,null],[{"rooms":2,"target":1,"walks":[{"from":1,"to":1,"minutes":3}]},{"rooms":2,"target":3,"walks":[]}]);
  const arcs=[[1,2],[2,1],[2,3],[3,2],[1,3],[3,1],[3,4],[4,2]];
  for(let mask=0;mask<256;mask++) for(let target=1;target<=4;target++) {
    const walks=arcs.map(([from,to],i)=>({from,to,minutes:i%4+1})).filter((_,i)=>mask&(1<<i));
    run({walks,target,rooms:4});
  }
  finish();
}

{
  const {run,finish}=suite("H06",[[[8,7],[8,3]],[8,7]],[{"entries":[{"id":1,"jury":0,"audience":0},{"id":2,"jury":0,"audience":0}]},{"entries":[{"id":2,"jury":5,"audience":0},{"id":2,"jury":3,"audience":1}]}]);
  for(let a=1;a<=3;a++)for(let b=1;b<=3;b++)for(let c=1;c<=3;c++)for(let pos=0;pos<=3;pos++){
    const entries=[a,b,c].map((jury,i)=>({id:9-i,jury,audience:2}));
    entries.splice(pos,0,{id:5,jury:10,audience:0});
    run({entries});
  }
  finish();
}

{
  const {run,finish}=suite("H07",[{"start":2,"length":4},{"start":0,"length":4}],[{"trail":"ABCA","limit":5},{"trail":"AX","limit":1}]);
  for(let len=1;len<=6;len++)for(let m=0;m<3**len;m++)for(let limit=1;limit<=3;limit++){
    const trail=m.toString(3).padStart(len,"0").split("").map(n=>"ABC"[n]).join("");
    run({trail,limit});
  }
  finish();
}

{
  const {run,finish}=suite("H08",[[0,6,5],[0,1,3]],[{"lanes":0,"visitors":[]},{"lanes":1,"visitors":[{"at":1,"duration":1,"fast":1}]}]);
  for(let lanes=1;lanes<=3;lanes++)for(let a=1;a<=5;a++)for(let b=0;b<=5;b++)for(let c=0;c<=5;c++)for(const fast of [true,false]){
    run({lanes,visitors:[{at:0,duration:a,fast:false},{at:b,duration:3,fast:false},{at:c,duration:2,fast}]});
  }
  finish();
}

{
  const {run,finish}=suite("H09",[[9200,7760],8160],[{"adults":4,"members":5,"ages":[]},{"adults":2,"members":0,"ages":[18]}]);
  for(let adults=1;adults<=12;adults++)for(let members=0;members<=adults;members++)for(let k=0;k<=14;k++){
    const ages=[5,...Array(k).fill(6)];
    run({adults,ages,members});
  }
  finish();
}

{
  const {run,finish}=suite("H10",[1,2],[{"n":2,"ballots":[{"rank":[1],"count":1}]},{"n":3,"ballots":[{"rank":[1,1,3],"count":4}]}]);
  for(let a=1;a<=5;a++) for(let b=1;b<=5;b++) for(let c=1;c<=4;c++) for(const rank of [[3],[3,1],[3,2]]) {
    const input={n:3,ballots:[{rank:[2,1,3],count:a},{rank:[1],count:b},{rank,count:c}]};
    run(input);
  }
  finish();
}

assert.equal(finished.size,10);
console.log("Classifications verified, examples and distinct controls verified, JSON validation and purity checks passed.");
console.log("TOTAL", JSON.stringify(all));
console.log("UNIQUE_CASES",all.valid+all.invalid,"SOURCE_CALLS",all.valid,"REFERENCE_CALLS",all.valid+all.invalid);
