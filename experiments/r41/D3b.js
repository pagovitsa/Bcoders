'use client'
import {useState} from 'react'

export default function Observatory(){
 const [result,set]=useState('Ready')
 const clear=()=>set('Ready')
 function plan(e){
  e.preventDefault()
  const form=e.currentTarget, bad=form.querySelector(':invalid')
  if(bad){
   set('Invalid')
   bad.focus()
   return
  }
  const [w,s,g]=Array.from(form.elements,x=>x.valueAsNumber)
  const n=Math.floor((w+g)/(s+g))
  const left=w-n*s-Math.max(n-1,0)*g
  set(n+' slots | '+left+' min left')
 }
 return <form noValidate onSubmit={plan} onReset={clear} onInput={clear}
  style={{display:'grid',gap:12,maxWidth:'26rem',margin:'auto',overflowWrap:'anywhere'}}>
  <h1>Observatory planner</h1>
  Count complete observations and time left. Adjustment takes time only between slots.
  {['window','slot','gap'].map((id,i)=>
   <label key={id} style={{display:'grid'}}>
    {['Available time','Each observation','Telescope adjustment'][i]} (minutes)
    <input data-testid={id} type="number" required min={i===2?0:1}
     defaultValue={[95,20,5][i]} style={{minWidth:0}}/>
   </label>)}
  <button data-testid="plan">Plan</button>
  <output data-testid="result" aria-live="polite">{result}</output>
  {result==='Invalid'&&'Use positive whole minutes. Adjustment can be zero.'}
  <button data-testid="reset" type="reset">Reset</button>
 </form>
}
