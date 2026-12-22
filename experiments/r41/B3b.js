'use client'
import React,{useState} from 'react'

export default function Observatory(){
  const [result,set]=useState(['Ready'])
  const clear=()=>set(['Ready'])
  function plan(e){
    e.preventDefault()
    const f=e.currentTarget
    const bad=f.querySelector(':invalid')
    if(bad){
      bad.focus()
      return set(['Invalid','Use positive whole minutes. Adjustment can be zero.'])
    }
    const [w,s,g]=Array.from(f.querySelectorAll('input'),i=>i.valueAsNumber)
    const n=Math.floor((w+g)/(s+g))
    const left=w-n*s-Math.max(n-1,0)*g
    set([`${n} slots | ${left} min left`,`Extend by ${s+(n?g:0)-left} min for one more slot.`])
  }
  return <form noValidate onSubmit={plan} onReset={clear} onInput={clear}
    style={{display:'grid',gap:12,gridTemplateColumns:'minmax(0,1fr)',overflowWrap:'anywhere'}}>
    <h1>Observatory planner</h1>
    <p>Only complete observations count. The telescope needs adjustment only between slots.</p>
    {[['window','Available',95],['slot','Per observation',20],['gap','Adjustment',5]].map(
      ([id,label,value])=><label key={id}>{label} (min)
        <input type="number" data-testid={id} required min={id==='gap'?0:1} defaultValue={value}
          style={{minWidth:0,width:'100%',boxSizing:'border-box'}}/>
      </label>)}
    <button data-testid="plan">Plan</button>
    <button type="reset" data-testid="reset">Reset</button>
    <output data-testid="result" aria-live="polite">{result[0]}</output>
    <div>{result[1]}</div>
  </form>
}
