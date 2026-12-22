'use client'
import React from 'react'

const fields = [
  ['window','Available time',95],
  ['slot','Observation',20],
  ['gap','Telescope adjustment',5]
]

export default function Observatory() {
  const [result,show] = React.useState('Ready')
  const clear = () => show('Ready')
  function plan(e) {
    e.preventDefault()
    const inputs = fields.map(([id]) => e.currentTarget.elements[id])
    const invalid = inputs.find(i => !i.validity.valid || !Number.isInteger(i.valueAsNumber))
    if (invalid) {
      invalid.focus()
      return show('Invalid')
    }
    const [time,slot,gap] = inputs.map(i => i.valueAsNumber)
    const n = Math.floor((time + gap) / (slot + gap))
    const left = time - n * slot - Math.max(0,n - 1) * gap
    show(n + ' slots | ' + left + ' min left')
  }
  return <main>
    <h1>Observatory slots</h1>
    <p>Count full observations and time left. Adjust the telescope only between slots.</p>
    <form noValidate onSubmit={plan} onInput={clear} onReset={clear}>
      {fields.map(([id,label,value]) =>
        <label key={id}>{label} (min)
          <input name={id} data-testid={id} defaultValue={value}
            type="number" required min={id==='gap'?0:1}/>
        </label>)}
      <button data-testid="plan">Plan</button>
      <button type="reset" data-testid="reset">Reset</button>
    </form>
    <output aria-live="polite" data-testid="result">{result}</output>
    {result==='Invalid' && <p>Use whole minutes. Only adjustment can be zero.</p>}
  </main>
}
