'use client'
import {useState} from 'react'

const order=[
  ['hikers','Number of hikers',4],
  ['share','Order per hiker (mL)',750],
  ['bottle','Bottle capacity (mL)',500]
]
export default function Packing(){
  const [result,set]=useState('Ready')
  function plan(e){
    e.preventDefault()
    const form=e.currentTarget
    const bad=form.querySelector('input:invalid')
    if(bad){
      set('Invalid')
      bad.focus()
      return
    }
    const [people,share,size]=order.map((_,i)=>form.elements[i].valueAsNumber)
    const total=people*share
    set(total+' mL / '+Math.ceil(total/size)+' bottles')
  }
  return <form noValidate onSubmit={plan} onInput={()=>set('Ready')}
    onReset={e=>{set('Ready');e.currentTarget.elements[0].focus()}}
    style={{display:'grid',gap:12,maxWidth:'30rem'}}>
    <h1>Hiking club water order</h1>
    <p>Enter positive whole numbers. Pack the combined order in whole bottles.</p>
    {order.map(([id,label,value])=>
      <label key={id} style={{display:'grid'}}>{label}
        <input type="number" data-testid={id} min="1" required defaultValue={value}/>
      </label>)}
    <output data-testid="result" aria-live="polite">{result}</output>
    <button data-testid="plan">Plan</button>
    <button data-testid="reset" type="reset">Reset</button>
  </form>
}
