'use client'
import {useState} from 'react'

export default function PrintOrder(){
  const [result,set]=useState('Ready')
  function plan(e){
    e.preventDefault()
    const [pages,copies,sides]=e.currentTarget.elements
    for(const field of [pages,copies]){
      if(!field.validity.valid){
        set('Invalid')
        field.focus()
        return
      }
    }
    set('Sheets '+Math.ceil(pages.value/sides.value)*copies.value)
  }
  return <form noValidate onSubmit={plan} onInput={()=>set('Ready')}
    onReset={e=>{set('Ready');e.currentTarget.elements[0].focus()}}
    style={{display:'grid',gap:12,maxWidth:'30rem',overflowWrap:'anywhere'}}>
    <h1>Print order</h1>
    <p>Each copy starts on a fresh sheet. Enter whole numbers from 1 to 999.</p>
    {['pages','copies'].map((id,i)=>
      <label key={id} style={{display:'grid'}}>{i?'Copies':'Pages per copy'}
        <input data-testid={id} type="number" min="1" max="999" required/>
      </label>)}
    <label style={{display:'grid'}}>Printing
      <select data-testid="sides" defaultValue="1">
        <option value="1">Single-sided</option>
        <option value="2">Double-sided</option>
      </select>
    </label>
    <output data-testid="result" aria-live="polite">{result}</output>
    <button data-testid="plan">Plan</button>
    <button type="reset" data-testid="reset">Reset</button>
  </form>
}
