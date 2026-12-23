import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { isDeepStrictEqual as same } from 'node:util'
const read = p => readFile(new URL(p, import.meta.url), 'utf8')
const answers = JSON.parse(await read('blind-a.json'))
const raw = await read('packets.json')
const packets = JSON.parse(raw)
const key = JSON.parse(await read('key.json'))
assert.equal(process.versions.node.split('.')[0], '24')
assert.equal(createHash('sha256').update(raw).digest('hex'), '0103b08381cfdf744ccf6a045f10ac6c6fd9cadf937e935759a7e7383a90055b')
console.log('Node', process.version, 'ICU', process.versions.icu)
const jsonInput = text => JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1))
const c = structuredClone
const references = {
  T01({bundles,orders,stock}) {
    const expand = ({sku,count}) => {
      const recipe = bundles.find(b=>b.sku===sku)
      const contents = recipe ? recipe.parts.flatMap(expand) : [sku]
      return Array.from({length:count},()=>contents).flat()
    }
    const parts = orders.flatMap(expand)
    return [...new Set(parts)].sort().map(sku=>({sku,count:parts.filter(p=>p===sku).length - (stock.find(r=>r.sku===sku)?.count??0)})).filter(r=>r.count>0)
  },
  T02({requests,stock,locked}) {
    const slots = requests.flatMap(r=>Array(r.count).fill(r))
    const assign = (i,left) => i===slots.length || left.some((d,j)=>d.ready && !locked.includes(d.serial) && slots[i].models.includes(d.model) && d.battery>=slots[i].min && assign(i+1,left.filter((_,k)=>k!==j)))
    return assign(0,stock)
  },
  T03({start,end,exceptions,weekly,free}) {
    // All examples lie in March 2025. At 01:00 UTC on 30 March Berlin advances by one hour.
    const days = []
    const offset = ms => ms<Date.parse('2025-03-30T01:00:00Z')?3600000:7200000
    for(let i=28;i<=31;i++){
      const label = '2025-03-'+i
      const utc = Date.parse(label+'T00:00:00Z')
      const lower = utc-offset(utc), upper = utc+86400000-offset(utc+86400000)
      if(Date.parse(start)>=upper || Date.parse(end)<=lower) continue
      const defaultDue = weekly.includes([5,6,7,1][i-28])
      if(exceptions.findLast(row=>row.day===label)?.charge??defaultDue)days.push(label)
    }
    return days.slice(free)
  },
  T04({moves,through,snapshot}) {
    const tally = (at,seq=Infinity) => [...new Set(moves.map(m=>m.sku))].sort().map(sku=>({sku,qty:moves.filter(m=>m.sku===sku && (m.at<at || (m.at===at&&m.seq<=seq))).reduce((n,m)=>n+m.delta,0)})).filter(x=>x.qty>0)
    assert.deepEqual(tally(snapshot.at,snapshot.seq),snapshot.balances)
    return tally(through)
  },
  T05({rows,tariffs}) {
    return tariffs.reduce((total,t)=>{
      const billed = rows.reduce((n,r)=>n+(r.pool===t.pool&&!r.waived?r.units:0),0)-t.included
      if(billed<=0)return total
      let charge=0
      for(let unit=1;unit<=billed;unit++)charge+=t.steps.find(step=>step.upTo===null||step.upTo>=unit).rate
      return total+Math.max(charge,t.minimum)
    },0)
  }
}
const adjacent = {
  T01X: d=>{const [a,x,b]=d.orders; d.orders=[x,a,b]; return []},
  T01Y: d=>{d.orders[0].count=2; return [{sku:'A',count:4}]},
  T02X: d=>{d.locked=['2']; return false},
  T02Y: d=>{d.stock[2].battery=60;return true},
  T03X: d=>{d.free=0;return ['2025-03-30','2025-03-31']},
  T03Y: d=>{d.end='2025-03-29T23:00:00Z';return []},
  T04X: d=>{d.moves[1].at=11;d.through=11;return [{sku:'A',qty:8}]},
  T04Y: d=>{d.moves[1].at=11;return [{sku:'A',qty:1}]},
  T05X: d=>{d.tariffs[0].included=5;return 0},
  T05Y: d=>{d.rows[1].units=2;return 10}
}
let main=0, controls=0
for(const id of ['T01','T02','T03','T04','T05']){
  const packet = packets.find(x=>x.id===id)
  const pair = answers[id]
  assert.equal(pair.previous, packet.source)
  assert.equal(pair.brief, packet.brief)
  const module = await import('data:text/javascript;base64,'+Buffer.from(packet.source).toString('base64'))
  const [evaluate] = Object.values(module)
  for(const label of ['X','Y']){
    const token = id+label
    const a=pair.answers[label]
    assert.equal(a.verdict,key[id].verdict)
    const inputs=[jsonInput(a.reproduce)]
    if(token==='T03X')for(const end of ['2025-03-30T22:00:00.000Z','2025-03-30T22:00:00.001Z'])inputs.push({...inputs[0],end})
    const parse = raw => token==='T03X'?JSON.parse('['+raw+']'):id==='T05'?[parseInt(raw,10)]:[JSON.parse(raw)]
    const expected=parse(a.expected), predicted=parse(a.predicted)
    const reference=inputs.map(references[id]), observed=inputs.map(d=>evaluate(c(d)))
    assert.deepEqual(observed,predicted,token+' predicted')
    assert.deepEqual(reference,expected,token+' expected')
    assert.equal(same(reference,observed),key[id].verdict==='pass')
    console.log(JSON.stringify({token,kind:'main',inputs,expected,observed,verdict:a.verdict}))
    main+=inputs.length
    const input=c(inputs.at(-1)), target=adjacent[token](input)
    assert.notDeepEqual(input,inputs.at(-1))
    if(token==='T01Y')assert.deepEqual(input,jsonInput(a.control.split(' αναμένεται ')[0]))
    const actual=evaluate(c(input))
    assert.deepEqual(target,references[id](input),token+' reference control')
    assert.deepEqual(actual,target,token+' control')
    console.log(JSON.stringify({token,kind:'control',input,expected:target,observed:actual}))
    controls++
  }
}
assert.equal(main,12)
assert.equal(controls,10)
console.log('PASS',main,'primary calls and',controls,'controls')
