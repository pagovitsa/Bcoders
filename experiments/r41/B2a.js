'use client'
import React, {useState} from 'react'

export default function PrintPlanner(){
  const [sheets,set] = useState(null)
  const clear = () => set(null)
  function plan(e){
    e.preventDefault()
    const form = e.currentTarget
    const bad = form.querySelector(':invalid')
    if(bad){
      bad.focus()
      return set(false)
    }
    const {pages,copies,sides} = form.elements
    const per = Math.ceil(pages.value/sides.value)
    set({total:per*copies.value,per,blank:pages.value%sides.value})
  }
  return <form noValidate onSubmit={plan} onChange={clear} onReset={clear}
    style={{display:'grid',gap:12,overflowWrap:'anywhere'}}>
    <h1>Print order</h1>
    <p>Each copy starts on a fresh sheet. Use whole numbers from 1 to 999.</p>
    {['pages','copies'].map(k=><label key={k}>
      {k==='pages'?'Pages per copy':'Copies'}
      <input type="number" min="1" max="999" required name={k} data-testid={k}/>
    </label>)}
    <label>Printing
      <select name="sides" data-testid="sides">
        <option value="1">Single-sided</option>
        <option value="2">Double-sided</option>
      </select>
    </label>
    <button data-testid="plan">Plan</button>
    <button type="reset" data-testid="reset">Reset</button>
    <output data-testid="result">{sheets===null?'Ready':sheets?'Sheets '+sheets.total:'Invalid'}</output>
    {sheets && <small>Sheets per copy · {sheets.per}{sheets.blank?' · Last back side blank':''}</small>}
  </form>
}
