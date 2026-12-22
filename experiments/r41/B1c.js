'use client'
import React,{useState} from 'react'

const fields=[
  ['hikers','Number of hikers',4],
  ['share','Order per hiker (mL)',750],
  ['bottle','Bottle capacity (mL)',500]
]
export default function WaterOrder(){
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
    const [hikers,share,bottle]=fields.map(([id])=>form.elements[id].valueAsNumber)
    const total=hikers*share
    set(`${total} mL / ${Math.ceil(total/bottle)} bottles`)
  }
  return <main style={{maxWidth:'30rem',margin:'auto',overflowWrap:'anywhere'}}>
    <h1>Hiking club water order</h1>
    <p>Enter whole numbers above zero. The club packs the combined order in whole bottles.</p>
    <form noValidate onSubmit={plan} onReset={clear} onInput={clear} style={{display:'grid',gap:16}}>
      {fields.map(([id,label,value])=><label key={id} style={{display:'grid',gap:4}}>
        {label}
        <input name={id} data-testid={id} type="number" min="1" required defaultValue={value} style={{minWidth:0}}/>
      </label>)}
      <div><button data-testid="plan">Plan</button> <button type="reset" data-testid="reset">Reset</button></div>
      <strong role="status" aria-live="polite" data-testid="result">{result}</strong>
    </form>
  </main>
}
