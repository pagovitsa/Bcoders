'use client'
import {useState} from 'react'

export default function PrintOrder(){
  const [result,show]=useState('Ready')
  const ready=()=>show('Ready')
  function plan(e){
    e.preventDefault()
    const form=e.currentTarget
    const bad=form.querySelector('input:invalid')
    if(bad){
      show('Invalid')
      return bad.focus()
    }
    const [pages,copies,sides]=form.elements
    show('Sheets '+Math.ceil(pages.value/sides.value)*copies.value)
  }
  return <form noValidate onSubmit={plan} onChange={ready} onReset={ready}
    style={{display:'grid',gridTemplateColumns:'minmax(0,1fr)',gap:14,overflowWrap:'anywhere'}}>
    <h1>Print order</h1>
    <p>Each copy starts on a fresh sheet. Enter whole numbers from 1 to 999.</p>
    {['pages','copies'].map((id,i)=><label key={id}>
      {i?'Copies':'Pages per copy'}
      <input data-testid={id} type="number" required min="1" max="999"
        style={{maxWidth:'100%',boxSizing:'border-box'}}/>
    </label>)}
    <label>Print sides
      <select data-testid="sides" style={{maxWidth:'100%'}}>
        <option value="1">Single-sided</option>
        <option value="2">Double-sided</option>
      </select>
    </label>
    <div><button data-testid="plan">Plan</button> <button type="reset" data-testid="reset">Reset</button></div>
    <output aria-live="polite" data-testid="result">{result}</output>
    {result==='Invalid'&&<small>Check the focused field. Use 1–999 without decimals.</small>}
  </form>
}
