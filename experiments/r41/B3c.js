'use client'
import React,{useState} from 'react'

export default function WaterOrder(){
  const [result,set]=useState(['Ready'])
  const clear=()=>set(['Ready'])
  function plan(e){
    e.preventDefault()
    const f=e.currentTarget
    const bad=f.querySelector(':invalid')
    if(bad){
      bad.focus()
      return set(['Invalid','Enter a positive whole number in each field.'])
    }
    const [hikers,share,bottle]=Array.from(f.querySelectorAll('input'),i=>i.valueAsNumber)
    const volume=hikers*share
    const count=Math.ceil(volume/bottle)
    set([`${volume} mL / ${count} bottles`,`Unused capacity · ${count*bottle-volume} mL`])
  }
  return <form noValidate onSubmit={plan} onReset={clear} onInput={clear}
    style={{display:'grid',gap:12,gridTemplateColumns:'minmax(0,1fr)',overflowWrap:'anywhere'}}>
    <h1>Hiking club water order</h1>
    <p>We combine the group order before rounding up to full bottles.</p>
    {[['hikers','Hikers',4],['share','Ordered per hiker (mL)',750],['bottle','Bottle capacity (mL)',500]].map(
      ([id,label,value])=><label key={id}>{label}
        <input type="number" data-testid={id} required min="1" defaultValue={value}
          style={{minWidth:0,width:'100%',boxSizing:'border-box'}}/>
      </label>)}
    <button data-testid="plan">Plan</button>
    <button type="reset" data-testid="reset">Reset</button>
    <output data-testid="result" aria-live="polite">{result[0]}</output>
    <div>{result[1]}</div>
  </form>
}
