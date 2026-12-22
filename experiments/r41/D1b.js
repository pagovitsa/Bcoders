'use client'
import {useState} from 'react'

const fields=[
  ['window','Available window',95],
  ['slot','Time per observation',20],
  ['gap','Telescope adjustment',5]
]
export default function Observatory(){
  const [result,set]=useState('Ready')
  function plan(e){
    e.preventDefault()
    const form=e.currentTarget
    const bad=form.querySelector('input:invalid')
    if(bad){
      set('Invalid')
      bad.focus()
      return
    }
    const [w,s,g]=fields.map((_,i)=>form.elements[i].valueAsNumber)
    const n=Math.floor((w+g)/(s+g))
    set(n+' slots | '+(w-n*s-Math.max(n-1,0)*g)+' min left')
  }
  return <form noValidate onSubmit={plan} onInput={()=>set('Ready')}
    onReset={e=>{set('Ready');e.currentTarget.elements[0].focus()}}
    style={{display:'grid',gap:12,maxWidth:'30rem'}}>
    <h1>Observatory slots</h1>
    <p>Count complete observations and time left. Allow for adjustments only between slots.</p>
    {fields.map(([id,label,value])=>
      <label key={id} style={{display:'grid'}}>{label} (min)
        <input type="number" data-testid={id} defaultValue={value}
          required min={id==='gap'?0:1}/>
      </label>)}
    <small>Use whole minutes. Only adjustment time can be zero.</small>
    <output data-testid="result" aria-live="polite">{result}</output>
    <button data-testid="plan">Plan</button>
    <button data-testid="reset" type="reset">Reset</button>
  </form>
}
