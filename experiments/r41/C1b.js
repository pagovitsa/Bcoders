'use client'
import React,{useState} from 'react'

export default function Observatory(){
  const [result,set]=useState('Ready')
  function plan(e){
    e.preventDefault()
    const form=e.currentTarget
    const bad=[...form.querySelectorAll('input')].find(x=>!x.validity.valid||!Number.isInteger(x.valueAsNumber))
    if(bad){
      set('Invalid')
      bad.focus()
      return
    }
    const [w,s,g]=Array.from(form.elements,x=>x.valueAsNumber)
    const n=Math.floor((w+g)/(s+g))
    set(n+' slots | '+(w-n*s-Math.max(n-1,0)*g)+' min left')
  }
  return <form className="order" aria-label="Slot planner" noValidate onSubmit={plan} onReset={()=>set('Ready')} onInput={()=>set('Ready')}>
    <h1>Observatory planner</h1>
    <p>Count complete observations and time left. Allow adjustment only between slots.</p>
    <style>{'.order label{display:grid;gap:4px;margin:12px 0}.order input,.order select{min-width:0}.order [role=status]{border-left:4px solid #1663bf;padding:10px;font-size:1.2em}.order :focus{outline:3px solid #1663bf;outline-offset:2px}'}</style>
    {[
      ['window','Available time',95],
      ['slot','Per observation',20],
      ['gap','Telescope adjustment',5]
    ].map(([id,title,value])=><label key={id}>{title} (minutes)
      <input data-testid={id} type="number" defaultValue={value} required min={id==='gap'?0:1}/>
    </label>)}
    <button data-testid="plan">Plan</button>{' '}
    <button data-testid="reset" type="reset">Reset</button>
    <p role="status" data-testid="result"><strong>{result}</strong></p>
  </form>
}
