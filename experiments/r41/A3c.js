'use client'
import {useState} from 'react'

export default function Packing(){
  const [plan,set]=useState(['Ready'])
  function calculate(e){
    e.preventDefault()
    const form=e.currentTarget
    if(!form.checkValidity()) return set(['Invalid','Enter a positive whole number in each field.'])
    const [hikers,share,size]=Array.from(form.elements,x=>+x.value)
    const total=hikers*share
    const bottles=Math.ceil(total/size)
    const spare=bottles*size-total
    set([total+' mL / '+bottles+' bottles',spare?spare+' mL spare capacity in the last bottle.':'All bottles filled exactly.'])
  }
  const clear=()=>set(['Ready'])
  return <form noValidate onSubmit={calculate} onChange={clear} onReset={clear}
    style={{display:'grid',gap:14,maxWidth:'30rem',margin:'auto'}}>
    <h1>Hiking club water order</h1>
    <p>Pack the whole group’s order together.</p>
    {['hikers','share','bottle'].map((id,i)=>
      <label key={id}>{['Number of hikers','Order per hiker (mL)','Bottle capacity (mL)'][i]}
        <input data-testid={id} type="number" min="1" defaultValue={[4,750,500][i]} required/>
      </label>)}
    <button data-testid="plan">Plan</button>
    <output data-testid="result" aria-live="polite">{plan[0]}</output>
    {plan[1]&&<small>{plan[1]}</small>}
    <button type="reset" data-testid="reset">Reset</button>
  </form>
}
