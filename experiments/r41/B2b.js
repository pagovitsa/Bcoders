'use client'
import React, {useState} from 'react'

const fields = [
  ['window','Available time',95],
  ['slot','Observation',20],
  ['gap','Telescope adjustment',5]
]
export default function Observatory(){
  const [result,set] = useState('Ready')
  const clear = () => set('Ready')
  function plan(e){
    e.preventDefault()
    const form = e.currentTarget
    const bad = form.querySelector(':invalid')
    if(bad){
      bad.focus()
      return set('Invalid')
    }
    const [time,slot,gap] = fields.map(([k])=>form.elements[k].valueAsNumber)
    const n = Math.floor((time+gap)/(slot+gap))
    const left = time-n*slot-Math.max(n-1,0)*gap
    set(n+' slots | '+left+' min left')
  }
  return <form noValidate onSubmit={plan} onChange={clear} onReset={clear}
    style={{display:'grid',gap:12,overflowWrap:'anywhere'}}>
    <h1>Observatory slots</h1>
    <p>Count full observations and unused minutes. Adjust the telescope only between slots.</p>
    {fields.map(([id,label,value])=><label key={id}>
      {label} (min)
      <input type="number" required name={id} min={id==='gap'?0:1}
        defaultValue={value} data-testid={id}/>
    </label>)}
    <small>Use whole minutes. Set adjustment to 0 for back-to-back slots.</small>
    <button data-testid="plan">Plan</button>
    <button type="reset" data-testid="reset">Reset</button>
    <output data-testid="result">{result}</output>
  </form>
}
