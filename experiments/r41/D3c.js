'use client'
import {useState} from 'react'

export default function Packing(){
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
  const [hikers,share,bottle]=form.elements
  const total=hikers.value*share.value
  set(total+' mL / '+Math.ceil(total/bottle.value)+' bottles')
 }
 return <form noValidate onSubmit={plan} onReset={clear} onInput={clear}
  style={{display:'grid',gap:12,maxWidth:'26rem',margin:'auto',overflowWrap:'anywhere'}}>
  <h1>Hiking club water order</h1>
  Pack the group order together. A partly filled bottle counts as one.
  {['hikers','share','bottle'].map((id,i)=>
   <label key={id} style={{display:'grid'}}>
    {['Number of hikers','Order per hiker (mL)','Bottle capacity (mL)'][i]}
    <input data-testid={id} type="number" required min="1"
     defaultValue={[4,750,500][i]} style={{minWidth:0}}/>
   </label>)}
  <button data-testid="plan">Plan</button>
  <output data-testid="result" aria-live="polite">{result}</output>
  {result==='Invalid'&&'Enter a whole number above zero in each field.'}
  <button data-testid="reset" type="reset">Reset</button>
 </form>
}
