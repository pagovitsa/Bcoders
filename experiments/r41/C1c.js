'use client'
import React,{useState} from 'react'

export default function Pack(){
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
    const [h,s,b]=Array.from(form.elements,x=>x.valueAsNumber)
    const total=h*s
    set(total+' mL / '+Math.ceil(total/b)+' bottles')
  }
  return <form className="order" aria-label="Water order" noValidate onSubmit={plan} onReset={()=>set('Ready')} onInput={()=>set('Ready')}>
    <h1>Hiking club water order</h1>
    <p>Fictional order. Add all shares, then round up once.</p>
    <style>{'.order label{display:grid;gap:4px;margin:12px 0}.order input,.order select{min-width:0}.order [role=status]{border-left:4px solid #1663bf;padding:10px;font-size:1.2em}.order :focus{outline:3px solid #1663bf;outline-offset:2px}'}</style>
    {[
      ['hikers','Hikers (people)',4],
      ['share','Order per hiker (mL)',750],
      ['bottle','Bottle capacity (mL)',500]
    ].map(([id,title,value])=><label key={id}>{title}
      <input data-testid={id} type="number" defaultValue={value} required min="1"/>
    </label>)}
    <button data-testid="plan">Plan</button>{' '}
    <button data-testid="reset" type="reset">Reset</button>
    <p role="status" data-testid="result"><strong>{result}</strong></p>
  </form>
}
