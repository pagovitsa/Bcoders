'use client'
import {useState} from 'react'

export default function Observatory(){
  const [plan,set]=useState(['Ready'])
  function calculate(e){
    e.preventDefault()
    const form=e.currentTarget
    if(!form.checkValidity()) return set(['Invalid','Enter whole minutes. Only adjustment can be zero.'])
    const [w,s,g]=Array.from(form.elements,x=>+x.value)
    const n=Math.floor((w+g)/(s+g))
    const left=w-n*s-Math.max(0,n-1)*g
    set([n+' slots | '+left+' min left','For one more slot, add '+(s+(n?g:0)-left)+' min.'])
  }
  const clear=()=>set(['Ready'])
  return <form noValidate onSubmit={calculate} onChange={clear} onReset={clear}
    style={{display:'grid',gap:14,maxWidth:'30rem',margin:'auto'}}>
    <h1>Observatory planner</h1>
    <p>Count full observations and time left. The telescope adjusts only between slots.</p>
    {['window','slot','gap'].map((id,i)=>
      <label key={id}>{['Available time','Observation length','Telescope adjustment'][i]} (min)
        <input data-testid={id} type="number" min={i===2?0:1} defaultValue={[95,20,5][i]} required/>
      </label>)}
    <button data-testid="plan">Plan</button>
    <output data-testid="result" aria-live="polite">{plan[0]}</output>
    {plan[1]&&<small>{plan[1]}</small>}
    <button type="reset" data-testid="reset">Reset</button>
  </form>
}
