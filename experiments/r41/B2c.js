'use client'
import React, {useState} from 'react'

const fields = [
  ['hikers','Hikers (people)',4],
  ['share','Order per hiker (mL)',750],
  ['bottle','Bottle capacity (mL)',500]
]
export default function Packing(){
  const [order,set] = useState(null)
  const clear = () => set(null)
  function plan(e){
    e.preventDefault()
    const form = e.currentTarget
    const bad = form.querySelector(':invalid')
    if(bad){
      bad.focus()
      return set(false)
    }
    const [people,share,size] = fields.map(([k])=>form.elements[k].valueAsNumber)
    const total = people*share
    const count = Math.ceil(total/size)
    set({text:total+' mL / '+count+' bottles',spare:count*size-total})
  }
  return <form noValidate onSubmit={plan} onInput={clear} onReset={clear}
    style={{display:'grid',gap:12,overflowWrap:'anywhere'}}>
    <h1>Hiking club water order</h1>
    <p>Enter positive whole numbers. We pack the group order together.</p>
    {fields.map(([id,label,value])=><label key={id}>
      {label}
      <input type="number" required name={id} min="1"
        defaultValue={value} data-testid={id}/>
    </label>)}
    <button data-testid="plan">Plan</button>
    <button type="reset" data-testid="reset">Reset</button>
    <output aria-live="polite" data-testid="result">
      {order===null?'Ready':order?order.text:'Invalid'}
    </output>
    {order && <small>Unused bottle capacity · {order.spare} mL</small>}
  </form>
}
