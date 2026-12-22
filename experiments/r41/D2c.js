'use client'
import {useState} from 'react'

export default function ClubOrder(){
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
    const [hikers,share,bottle]=form.elements
    const total=hikers.value*share.value
    show(total+' mL / '+Math.ceil(total/bottle.value)+' bottles')
  }
  return <form noValidate onSubmit={plan} onInput={ready} onReset={ready}
    style={{display:'grid',gridTemplateColumns:'minmax(0,1fr)',gap:14}}>
    <h1>Hiking club water order</h1>
    <p>For this sample order, we combine all shares before rounding up to full bottles.</p>
    {['hikers','share','bottle'].map((id,i)=><label key={id}>
      {['Hikers (people)','Ordered per hiker (mL)','Bottle capacity (mL)'][i]}
      <input data-testid={id} type="number" required min="1" defaultValue={[4,750,500][i]}
        style={{maxWidth:'100%',boxSizing:'border-box'}}/>
    </label>)}
    <div><button data-testid="plan">Plan</button> <button type="reset" data-testid="reset">Reset</button></div>
    <output aria-live="polite" data-testid="result">{result}</output>
    {result==='Invalid'&&<small>Enter a whole number above zero in each field.</small>}
  </form>
}
