'use client'
import {useState} from 'react'

export default function Observatory(){
 const [result,set]=useState('Ready')
 function plan(e){
  e.preventDefault()
  const fields=Array.from(e.currentTarget.elements).slice(0,3)
  for(const field of fields) if(!field.validity.valid){
   field.focus()
   return set('Invalid')
  }
  const [w,s,g]=fields.map(f=>f.valueAsNumber)
  const n=Math.floor((w+g)/(s+g))
  set(n+' slots | '+(w-n*s-Math.max(n-1,0)*g)+' min left')
 }
 return <main>
  <h1>Observatory slots</h1>
  <p>Count full observations and time left. Allow adjustment only between slots.</p>
  <form noValidate onSubmit={plan} onInput={()=>set('Ready')}
   onReset={e=>{set('Ready');e.currentTarget.elements[0].focus()}}>
   <style>{`form :focus-visible{outline:3px solid #067677;outline-offset:3px}input:user-invalid{border-color:#b03021}`}</style>
   {['window','slot','gap'].map((id,i)=><label key={id}>
    {['Available time','Per observation','Telescope adjustment'][i]} (min)
    <input type="number" required min={i===2?0:1} defaultValue={[95,20,5][i]} data-testid={id}/>
   </label>)}
   <small>Whole minutes only. Adjustment can be zero.</small>
   <button data-testid="plan">Plan</button>
   <button type="reset" data-testid="reset">Reset</button>
   <output data-testid="result" aria-live="polite">{result}</output>
  </form>
 </main>
}
