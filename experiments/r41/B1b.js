'use client'
import React,{useState} from 'react'

const fields=[
  ['window','Available time',95],
  ['slot','Observation length',20],
  ['gap','Telescope adjustment',5]
]
export default function Observatory(){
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
    const [w,s,g]=fields.map(([id])=>form.elements[id].valueAsNumber)
    const n=Math.floor((w+g)/(s+g))
    const left=w-n*s-Math.max(0,n-1)*g
    set(`${n} slots | ${left} min left`)
  }
  return <main style={{maxWidth:'30rem',margin:'auto',overflowWrap:'anywhere'}}>
    <h1>Observatory planner</h1>
    <p>Find how many full observations fit and how much time remains. Allow adjustment time only between slots.</p>
    <form noValidate onSubmit={plan} onReset={clear} onInput={clear} style={{display:'grid',gap:16}}>
      {fields.map(([id,label,value])=><label key={id} style={{display:'grid',gap:4}}>
        {label} (minutes)
        <input name={id} data-testid={id} type="number" min={id==='gap'?0:1} required defaultValue={value} style={{minWidth:0}}/>
      </label>)}
      <div><button data-testid="plan">Plan</button> <button type="reset" data-testid="reset">Reset</button></div>
      <strong role="status" data-testid="result">{result}</strong>
    </form>
  </main>
}
