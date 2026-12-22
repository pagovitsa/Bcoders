'use client'
import {useState} from 'react'

export default function Press(){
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
  const [pages,copies,sides]=form.elements
  set('Sheets '+Math.ceil(pages.value/sides.value)*copies.value)
 }
 return <form noValidate onSubmit={plan} onReset={clear} onInput={clear}
  style={{display:'grid',gap:12,maxWidth:'26rem',margin:'auto',overflowWrap:'anywhere'}}>
  <h1>Print order</h1>
  Each copy starts on a fresh sheet. Enter whole numbers from 1 to 999.
  {['pages','copies'].map((id,i)=>
   <label key={id} style={{display:'grid'}}>{i?'Copies':'Pages per copy'}
    <input data-testid={id} type="number" required min="1" max="999" style={{minWidth:0}}/>
   </label>)}
  <label style={{display:'grid'}}>Print sides
   <select data-testid="sides" defaultValue="1">
    <option value="1">Single-sided</option>
    <option value="2">Double-sided</option>
   </select>
  </label>
  <button data-testid="plan">Plan</button>
  <output data-testid="result" aria-live="polite">{result}</output>
  {result==='Invalid'&&'Correct the focused field and plan again.'}
  <button data-testid="reset" type="reset">Reset</button>
 </form>
}
