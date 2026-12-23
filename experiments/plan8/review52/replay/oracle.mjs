// Node 24, no third-party packages. Run from the directory containing the packets.
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { isDeepStrictEqual as same } from "node:util";
import { createHash } from "node:crypto";

assert.equal(process.versions.node.split(".")[0], "24");
const raw = await readFile("packets.json");
const packets = JSON.parse(raw);
const key = JSON.parse(await readFile("key.json", "utf8"));
const lock = process.argv.includes("--record-examples");
const variants = {
  "minimumCases": [
    [
      "visited.has(box.left)",
      "visited.has(JSON.stringify([box.left, box.tag]))"
    ],
    [
      "visited.add(box.left)",
      "visited.add(JSON.stringify([box.left, box.tag]))"
    ]
  ],
  "canSupply": [
    [
      "holder === undefined",
      "!holder"
    ]
  ],
  "creditRows": [
    [
      "Math.round(open * batch.qty / units)",
      "Math.round(original.net * (batch.qty + (past?.qty ?? 0)) / original.qty) - (past?.cents ?? 0)"
    ]
  ],
  "rentalDays": [
    [
      "Date.parse(end) - 1",
      "Date.parse(end)"
    ]
  ],
  "pickList": [
    [
      "times === 1 ? row : { sku, count: times * row.count }",
      "{ sku, count: times * row.count }"
    ]
  ],
  "statement": [
    [
      "if (row.period > cutoff)",
      "if (row.void || row.period > cutoff)"
    ]
  ],
  "peakLoad": [
    [
      "byVisit.set(stop.visit, sheets.get(stop.site));",
      "byVisit.set(stop.visit, {out: 0, incoming: 0});"
    ]
  ],
  "resumeCounts": [
    [
      "const from = afterTime(timeline, snapshot.at);",
      "const from = timeline.findIndex(x => x.at === snapshot.at && x.seq === snapshot.seq) + 1;"
    ]
  ],
  "serviceCharge": [
    [
      "if (quantity <= 0) return 0;",
      "if (quantity < 0) return 0;"
    ]
  ],
  "sourcingCost": [
    [
      "i + \"/\" + used.size",
      "JSON.stringify([i, [...used].sort()])"
    ]
  ]
};

const load = source => import("data:text/javascript;base64," + Buffer.from(source, "utf8").toString("base64"));
const modules = new Map(), finished = new Set();
assert.equal(packets.length,10);
assert.deepEqual(Object.keys(key), packets.map(p=>p.id));
for (const [index,p] of packets.entries()) {
  assert.equal(p.id,"T"+String(index+1).padStart(2,"0"));
  assert.deepEqual(Object.keys(p), ["id","brief","source"]);
  assert.ok(p.brief.length && p.source.length && Buffer.byteLength(p.source) <= 5500);
  const original = await load(p.source);
  const names = Object.keys(original);
  assert.equal(names.length,1);
  const fn = names[0];
  let changed = p.source;
  for (const [before,after] of variants[fn]) {
    assert.equal(changed.split(before).length,2);
    changed = changed.replace(before,after);
  }
  const control = await load(changed);
  modules.set(p.id,{fn,original:original[fn],control:control[fn]});
}

let unique = 0, totalFailures = 0, controlFailures = 0;
console.log("Node",process.version,"ICU",process.versions.icu);
console.log("packets.json SHA-256",createHash("sha256").update(raw).digest("hex"));
function suite(id, fn) {
  const pair = modules.get(id), record = key[id];
  assert.equal(pair.fn,fn);
  assert.ok(["pass","repair"].includes(record.verdict));
  const fault = record.verdict === "repair";
  const seen = new Set();
  let errors=0, altered=0, example=null, counterexample=null;
  function check(input, expected) {
    const encoded = JSON.stringify(input);
    assert.ok(!seen.has(encoded),id+" duplicate input");
    seen.add(encoded);
    const got = pair.original(JSON.parse(encoded));
    const alt = pair.control(JSON.parse(encoded));
    const ok = same(got,expected), changedOk = same(alt,expected);
    if(!ok) errors++;
    if(!changedOk) altered++;
    if(fault) assert.ok(changedOk,id+" unexpected error after correction");
    else assert.ok(ok,id+" unexpected error in accepted packet");
    const witness = {input,expected,observed:got,control:alt};
    if(ok && changedOk && !example) example = witness;
    if(ok !== changedOk && !counterexample) counterexample = witness;
  }
  function done() {
    assert.ok(!finished.has(id));
    finished.add(id);
    assert.ok(counterexample && example && errors<seen.size && altered<seen.size,id+" insufficient coverage");
    const evidence = "Είσοδος " + JSON.stringify(counterexample.input)
      + " · Αναμενόμενο " + JSON.stringify(counterexample.expected)
      + " · Παρατηρήθηκε " + JSON.stringify(counterexample.observed)
      + (fault ? " · Στο διορθωμένο αντίγραφο " : " · Στο σκόπιμα αλλοιωμένο αντίγραφο ")
      + JSON.stringify(counterexample.control);
    if(lock) {
      assert.equal(record.example,"");
      record.example=evidence;
    } else assert.equal(record.example,evidence);
    console.log(id,record.verdict,"distinct",seen.size,"mismatch_original",errors,"mismatch_variant",altered);
    console.log("  discriminator",JSON.stringify(counterexample));
    console.log("  matching_input",JSON.stringify(example));
    unique+=seen.size; totalFailures+=errors; controlFailures+=altered;
  }
  return {check,done};
}

{
  const {check,done}=suite("T01", "pickList");
  const p=(sku,count)=>({sku,count});
  for (const a of [1,2]) for(const b of [1,2]) for(const c of [1,2]) for(const t of [1,2]) for(const stockA of [0,2,6]) for(const reverse of [false,true]){
    const bundles=[{sku:"K",parts:[p("A",a),p("B",1)]},{sku:"L",parts:[p("K",b),p("A",c)]}];
    const orders=[p("L",t),p("K",1)]; if(reverse)orders.reverse();
    const stock=[p("A",stockA),p("B",1)];
    const expected=[p("A",t*(a*b+c)+a-stockA),p("B",t*b)].filter(x=>x.count>0);
    check({bundles,orders,stock},expected);
  }
  done();
}

{
  const {check,done}=suite("T02", "canSupply");
  function brute(rows, items) {
    if (!rows.length) return true;
    const [row,...rest]=rows;
    return items.some((x,i)=>x.battery>=row.min && row.models.includes(x.model) && brute(rest,items.filter((_,j)=>j!==i)));
  }
  const opts=[["A","B"],["A","C"],["A"],["B","C"],["C"]];
  for(const models of opts) for(const second of opts) for(const count of [1,2]) for(const min of [20,80]) for(const lock of [true,false]){
    const stock=["A","B","C","A"].map((model,i)=>({serial:"D"+i,model,battery:[90,80,40,90][i],ready:i!==3}));
    const requests=[{models,min,count},{models:second,min:20,count:1}];
    const locked=lock?["D2"]:[];
    check({stock,requests,locked},brute(requests.flatMap(x=>Array(x.count).fill(x)),stock.filter(x=>x.ready&&!locked.includes(x.serial))));
  }
  check({stock:[],requests:[],locked:[]},true);
  done();
}

{
  const {check,done}=suite("T03", "rentalDays");
  const ranges=[
    ["2026-03-27T23:00:00Z","2026-03-29T22:00:00Z",["2026-03-28","2026-03-29"]],
    ["2026-10-23T22:00:00Z","2026-10-26T23:00:00Z",["2026-10-24","2026-10-25","2026-10-26"]],
    ["2026-10-25T00:50:00Z","2026-10-25T01:10:00Z",["2026-10-25"]],
    ["2028-02-28T22:59:59Z","2028-02-29T23:00:00.001Z",["2028-02-28","2028-02-29","2028-03-01"]]
  ];
  for (const [start,end,days] of ranges) for (const weekly of [[1,2,3,4,5,6,7],[6,7],[1,2,3],[]]) for(const free of [0,1,2,5]) for(const charge of [false,true,null]){
    const exceptions=charge===null?[]:[{day:days[0],charge:!charge},{day:days[0],charge}];
    const expected=days.filter((d,i)=>!i && charge!==null ? charge : weekly.includes([7,1,2,3,4,5,6][new Date(d).getUTCDay()])).slice(free);
    check({start,end,weekly,exceptions,free},expected);
  }
  done();
}

{
  const {check,done}=suite("T04", "resumeCounts");
  for(const gap of [0,1]) for(const amount of [1,2,3]) for(const start of [0,1,2,3]) for(const through of [101,102]) for(const reverse of [true,false]) {
    const rows=[[100,1,"A",6],[100+gap,2,"B",amount],[101,3,"A",-2],[101,4,"B",2],[102,1,"A",5]];
    const moves=rows.map(([at,seq,sku,delta])=>({at,seq,sku,delta}));
    function count(entries){
      return ["A","B"].map(sku=>({sku,qty:entries.filter(x=>x.sku===sku).reduce((n,x)=>n+x.delta,0)})).filter(x=>x.qty);
    }
    const {at,seq}=moves[start],snapshot={at,seq,balances:count(moves.slice(0,start+1))};
    const expected=count(moves.filter(x=>x.at<=through));
    check({snapshot,moves:reverse?moves.reverse():moves,through},expected);
  }
  done();
}

{
  const {check,done}=suite("T05", "serviceCharge");
  for(const x of [1,2,3,5,8,11]) for(const y of [1,4]) for(const included of [0,2,6]) for(const minimum of [0,7]) for(const waived of [true,false]) for(const rate of [0,3]){
    const rows=[{pool:"A",units:x,waived:false},{pool:"B",units:2,waived:false},{pool:"A",units:y,waived}];
    const steps=[{upTo:2,rate},{upTo:5,rate:2},{upTo:null,rate:1}];
    const tariffs=[{pool:"A",included,minimum,steps},{pool:"B",included:1,minimum:5,steps},{pool:"C",included:1,minimum:10,steps}];
    const q=x+(waived?0:y)-included;
    let charge=0;
    for(let i=1;i<=q;i++)charge+=i<=2?rate:i<=5?2:1;
    check({rows,tariffs},5+(q>0?Math.max(minimum,charge):0));
  }
  done();
}

{
  const {check, done} = suite("T06", "minimumCases");
  function optimal({capacity, goods}) {
    const n = 1 << goods.length, dp = Array(n).fill(Infinity);
    dp[0] = 0;
    for (let mask = 1; mask < n; mask++) {
      const group = goods.filter((_, i) => mask & (1 << i));
      const kinds = new Set(group.map(x => x.family));
      if (group.reduce((t,x) => t+x.units,0) <= capacity && !(kinds.has("fabric") && kinds.has("paint"))) dp[mask] = 1;
      else for(let part=(mask-1)&mask; part; part=(part-1)&mask) dp[mask]=Math.min(dp[mask],dp[part]+dp[mask^part]);
    }
    return dp.at(-1);
  }
  for(const capacity of [6,7,8]) for(const family of ["fabric","paint","general"]) for(const a of [2,3]) for(const b of [1,2,3]) for(const c of [0,1,2]) {
    const goods = [[4,"fabric"],[4,"paint"],[a,"general"],[b,family],[c,"paint"]]
      .map(([units,family],id)=>({id:id+1,units,family})).filter(x=>x.units);
    const input={capacity,goods}; check(input, optimal(input));
  }
  check({capacity:3,goods:[]},0);
  done();
}

{
  const {check,done}=suite("T07", "sourcingCost");
  for(const ax of [1,5,12]) for(const bx of [3,10]) for(const f of [0,5,15]) for(const g of [0,8]) for(const available of [0,1]) for(const reverse of [false,true]){
    const needs=[{sku:"X",count:1},{sku:"Y",count:1}];
    const hubs=[{id:"A",freight:f,offers:[{sku:"X",available:1,price:ax}]},
      {id:"B",freight:g,offers:[{sku:"X",available:1,price:bx},{sku:"Y",available,price:4}]}];
    if(reverse)needs.reverse();
    const expected=available?Math.min(ax+f+4+g,bx+4+g):null;
    check({needs,hubs},expected);
  }
  check({needs:[],hubs:[]},0);
  done();
}

{
  const {check,done}=suite("T08", "statement");
  for (const cutoff of [1,2,3,4]) for(const voided of [true,false]) for(const account of ["A","B"]) for(const pay of [50,120,190]) for(const reversal of [0,20]) for(const reverse of [false,true]){
    const revisions=[
      {doc:"D",account:"A",rev:1,period:1,void:false,cents:100},
      {doc:"E",account:"A",rev:1,period:1,void:false,cents:100},
      {doc:"D",account,rev:3,period:4,void:false,cents:80},
      {doc:"D",account,rev:2,period:2,void:voided,cents:130}
    ];
    if(reverse)revisions.reverse();
    const payments=[{doc:"D",period:3,cents:-reversal,ref:"F2"},{doc:"D",period:1,cents:pay,ref:"F1"}];
    const value=cutoff===1?100:cutoff===4?80:voided?0:130;
    const delta=Math.max(0,value-pay+(cutoff>=3?reversal:0));
    const separate=account==="B"&&cutoff>1;
    const expected=[{account:"A",cents:100+(separate?0:delta)}];
    if(separate&&delta)expected.push({account:"B",cents:delta});
    check({revisions,payments,cutoff},expected);
  }
  done();
}

{
  const {check,done}=suite("T09", "peakLoad");
  for(const repeat of [true,false]) for(const w of [4,7,12]) for(const initial of [2,8]) for(const end of [1,2,3]) for(const begin of [1,2,3]) for(const through of [false,true]){
    const stops=[{visit:1,site:"A"},{visit:2,site:"B"},{visit:3,site:repeat?"A":"C"}];
    const cargo=[{id:1,kg:initial,load:null,unload:end},{id:2,kg:w,load:begin,unload:null}];
    if(through)cargo.push({id:3,kg:5,load:1,unload:3});
    const loads=[0,1,2,3].map(leg=>cargo.filter(x=>(x.load??0)<=leg && (x.unload??4)>leg).reduce((s,x)=>s+x.kg,0));
    check({stops,cargo},Math.max(...loads));
  }
  done();
}

{
  const {check,done}=suite("T10", "creditRows");
  for(const net of [1001,1000,800,2307,5]) for(let qty=3;qty<=8;qty++) for(let past=0;past<qty;past++) for(let count=1;count<=qty-past;count++){
    const current=k=>Math.floor((2*net*k+qty)/(2*qty));
    const invoice=[{line:"A",qty,net},{line:"B",qty:2,net:250}];
    const posted=past?[{line:"A",qty:past,cents:current(past)}]:[];
    const scan=[{line:"B",qty:1},{line:"A",qty:1},{line:"B",qty:1}];
    if(count>1) scan.push({line:"A",qty:count-1});
    check({invoice,posted,scan},[{line:"B",qty:2,cents:250},{line:"A",qty:count,cents:current(past+count)-current(past)}]);
  }
  done();
}

assert.equal(finished.size,10);
if(lock) await writeFile("key.json",JSON.stringify(key,null,2)+"\n","utf8");
console.log("Original mismatches",totalFailures,"variant mismatches",controlFailures);
console.log("UNIQUE_CASES",unique,"ORIGINAL_RUNS",unique,"CONTROL_RUNS",unique,"TOTAL_EXECUTIONS",2*unique);
console.log("All ten packet classifications and controls verified.");
