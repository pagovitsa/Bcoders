'use client'
import React,{useState} from 'react'

export default function Press(){
  const [result,set]=useState('Ready')
  function plan(e){
    e.preventDefault()
    const form=e.currentTarget
    const bad=[...form.querySelectorAll('input')].find(x=>!x.validity.valid||!Number.isInteger(x.valueAsNumber))
    if(bad){
      set('Invalid')
      bad.focus()
      return
    }
    const [pages,copies,sides]=form.elements
    set('Sheets '+Math.ceil(pages.value/sides.value)*copies.value)
  }
  return <form className="order" aria-label="Print order" noValidate onSubmit={plan} onReset={()=>set('Ready')} onInput={()=>set('Ready')}>
    <h1>Print workshop</h1>
    <p>Each copy starts on a fresh sheet. Enter whole numbers from 1 to 999.</p>
    <style>{'.order label{display:grid;gap:4px;margin:12px 0}.order input,.order select{min-width:0}.order [role=status]{border-left:4px solid #1663bf;padding:10px;font-size:1.2em}.order :focus{outline:3px solid #1663bf;outline-offset:2px}'}</style>
    {['pages','copies'].map((id,i)=><label key={id}>{i?'Copies':'Pages per copy'}
      <input data-testid={id} type="number" required min="1" max="999"/>
    </label>)}
    <label>Paper sides
      <select data-testid="sides">
        <option value="1">Single-sided</option>
        <option value="2">Double-sided</option>
      </select>
    </label>
    <button data-testid="plan">Plan</button>{' '}
    <button data-testid="reset" type="reset">Reset</button>
    <p role="status" data-testid="result"><strong>{result}</strong></p>
  </form>
}
