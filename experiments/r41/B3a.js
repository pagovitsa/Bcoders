'use client'
import React,{useState} from 'react'

export default function PrintOrder(){
  const [result,set]=useState(['Ready'])
  const clear=()=>set(['Ready'])
  function plan(e){
    e.preventDefault()
    const f=e.currentTarget
    const bad=f.querySelector(':invalid')
    if(bad){
      bad.focus()
      return set(['Invalid','Enter whole numbers from 1 to 999.'])
    }
    const {pages,copies,sides}=f.elements
    const per=Math.ceil(pages.value/sides.value)
    const note=pages.value%sides.value?' · Last sheet has a blank back':''
    set(['Sheets '+per*copies.value,`${per} per copy${note}`])
  }
  return <form noValidate onSubmit={plan} onReset={clear} onInput={clear}
    style={{display:'grid',gap:12,gridTemplateColumns:'minmax(0,1fr)',overflowWrap:'anywhere'}}>
    <h1>Print order</h1>
    <p>Each copy starts on a fresh sheet. Use 1–999 per field.</p>
    {['pages','copies'].map(id=><label key={id}>
      {id==='pages'?'Pages per copy':'Copies'}
      <input type="number" name={id} data-testid={id} required min="1" max="999"
        style={{minWidth:0,width:'100%',boxSizing:'border-box'}}/>
    </label>)}
    <label>Printing
      <select style={{display:'block',maxWidth:'100%'}} name="sides" data-testid="sides">
        <option value="1">Single-sided</option>
        <option value="2">Double-sided</option>
      </select>
    </label>
    <button data-testid="plan">Plan</button>
    <button type="reset" data-testid="reset">Reset</button>
    <output data-testid="result" aria-live="polite">{result[0]}</output>
    <div>{result[1]}</div>
  </form>
}
