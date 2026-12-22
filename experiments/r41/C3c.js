'use client'
import {useState} from 'react'

export default function Packing(){
 const [result,set]=useState('Ready')
 function plan(e){
  e.preventDefault()
  const [h,s,b]=e.currentTarget.elements
  for(const field of [h,s,b]) if(!field.validity.valid){
   field.focus()
   return set('Invalid')
  }
  const total=h.value*s.value
  set(total+' mL / '+Math.ceil(total/b.value)+' bottles')
 }
 return <main>
  <h1>Hiking club water order</h1>
  <p>Enter positive whole numbers. We pack the group’s total order together and round up to full bottles.</p>
  <form noValidate onSubmit={plan} onInput={()=>set('Ready')}
   onReset={e=>{set('Ready');e.currentTarget.elements[0].focus()}}>
   <style>{`form :focus-visible{outline:3px solid #067677;outline-offset:3px}input:user-invalid{border-color:#b03021}`}</style>
   {['hikers','share','bottle'].map((id,i)=><label key={id}>
    {['Hikers (people)','Ordered per hiker (mL)','Bottle capacity (mL)'][i]}
    <input type="number" required min="1" defaultValue={[4,750,500][i]} data-testid={id}/>
   </label>)}
   <button data-testid="plan">Plan</button>
   <button type="reset" data-testid="reset">Reset</button>
   <output data-testid="result" aria-live="polite">{result}</output>
  </form>
 </main>
}
