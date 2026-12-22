'use client'
import {useState} from 'react'

export default function Press(){
 const [result,set]=useState('Ready')
 function plan(e){
  e.preventDefault()
  const [p,c,s]=e.currentTarget.elements
  for(const field of [p,c]) if(!field.validity.valid){
   field.focus()
   return set('Invalid')
  }
  set('Sheets '+Math.ceil(p.value/s.value)*c.value)
 }
 return <main>
  <h1>Print workshop</h1>
  <p>Each copy starts on a fresh sheet. Enter whole numbers from 1 to 999.</p>
  <form noValidate onSubmit={plan} onInput={()=>set('Ready')}
   onReset={e=>{set('Ready');e.currentTarget.elements[0].focus()}}>
   <style>{`form :focus-visible{outline:3px solid #067677;outline-offset:3px}input:user-invalid{border-color:#b03021}`}</style>
   {['pages','copies'].map((id,i)=><label key={id}>
    {i?'Copies':'Pages per copy'}
    <input type="number" required min="1" max="999" data-testid={id}/>
   </label>)}
   <label>Print sides
    <select data-testid="sides">
     <option value="1">Single-sided</option>
     <option value="2">Double-sided</option>
    </select>
   </label>
   <button data-testid="plan">Plan</button>
   <button type="reset" data-testid="reset">Reset</button>
   <output data-testid="result" aria-live="polite">{result}</output>
  </form>
 </main>
}
