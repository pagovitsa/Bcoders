'use client'
import React,{useState} from 'react'

export default function PrintOrder(){
  const [result,set]=useState('Ready')
  const clear=()=>set('Ready')
  function plan(e){
    e.preventDefault()
    const form=e.currentTarget
    const bad=form.querySelector('input:invalid')
    if(bad){
      bad.focus()
      return set('Invalid')
    }
    const {pages,copies,sides}=form.elements
    set('Sheets '+Math.ceil(pages.valueAsNumber/sides.value)*copies.valueAsNumber)
  }
  const row={display:'grid',gap:4}
  return <main style={{maxWidth:'30rem',margin:'auto',overflowWrap:'anywhere'}}>
    <h1>Print order</h1>
    <p>Each copy starts on a fresh sheet. Enter whole numbers from 1 to 999.</p>
    <form noValidate onSubmit={plan} onReset={clear} onChange={clear} style={{...row,gap:16}}>
      {['pages','copies'].map((id,i)=><label key={id} style={row}>
        {i?'Copies':'Pages per copy'}
        <input name={id} data-testid={id} type="number" min="1" max="999" required style={{minWidth:0}}/>
      </label>)}
      <label style={row}>Printing
        <select name="sides" data-testid="sides">
          <option value="1">Single-sided</option>
          <option value="2">Double-sided</option>
        </select>
      </label>
      <div><button data-testid="plan">Plan</button> <button type="reset" data-testid="reset">Reset</button></div>
      <strong role="status" data-testid="result">{result}</strong>
    </form>
  </main>
}
