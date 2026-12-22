'use client'
import {useState} from 'react'

export default function Observatory(){
  const [result,show]=useState('Ready')
  const ready=()=>show('Ready')
  function plan(e){
    e.preventDefault()
    const form=e.currentTarget
    const bad=form.querySelector('input:invalid')
    if(bad){
      show('Invalid')
      return bad.focus()
    }
    const [w,s,g]=Array.from(form.querySelectorAll('input'),x=>x.valueAsNumber)
    const n=Math.floor((w+g)/(s+g))
    show(n+' slots | '+(w-n*s-Math.max(n-1,0)*g)+' min left')
  }
  return <form noValidate onSubmit={plan} onReset={ready} onChange={ready}
    style={{display:'grid',gap:12,gridTemplateColumns:'minmax(0,1fr)'}}>
    <h1>Observatory planner</h1>
    <p>Count full observations and time left. Adjustment takes time only between slots.</p>
    {['window','slot','gap'].map((id,i)=><label key={id}>
      {['Available time','Each observation','Telescope adjustment'][i]} (minutes)
      <input type="number" required min={i===2?0:1} defaultValue={[95,20,5][i]}
        data-testid={id} style={{maxWidth:'100%',boxSizing:'border-box'}}/>
    </label>)}
    <div><button data-testid="plan">Plan</button> <button type="reset" data-testid="reset">Reset</button></div>
    <output aria-live="polite" data-testid="result">{result}</output>
    {result==='Invalid'&&<small>Use whole minutes above zero. Only adjustment can be zero.</small>}
  </form>
}
