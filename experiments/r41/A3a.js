'use client'
import {useState} from 'react'

export default function Order(){
  const [plan,set]=useState(['Ready'])
  function calculate(e){
    e.preventDefault()
    const form=e.currentTarget
    if(!form.checkValidity()) return set(['Invalid','Use whole numbers from 1 to 999.'])
    const [pages,copies,sides]=Array.from(form.elements,x=>+x.value)
    const per=Math.ceil(pages/sides)
    set(['Sheets '+per*copies,per+' per copy × '+copies+
      (pages%sides?' · Each copy ends with a blank side.':'')])
  }
  const clear=()=>set(['Ready'])
  return <form noValidate onSubmit={calculate} onChange={clear} onReset={clear}
    style={{display:'grid',gap:14,maxWidth:'30rem',margin:'auto'}}>
    <h1>Print order</h1>
    <p>Each copy starts on a fresh sheet.</p>
    {['pages','copies'].map((id,i)=>
      <label key={id}>{i?'Copies':'Pages per copy'}
        <input data-testid={id} type="number" min="1" max="999" required/>
      </label>)}
    <label>Printing
      <select data-testid="sides" defaultValue="1">
        <option value="1">Single-sided</option>
        <option value="2">Double-sided</option>
      </select>
    </label>
    <button data-testid="plan">Plan</button>
    <output data-testid="result" aria-live="polite">{plan[0]}</output>
    {plan[1]&&<small>{plan[1]}</small>}
    <button type="reset" data-testid="reset">Reset</button>
  </form>
}
