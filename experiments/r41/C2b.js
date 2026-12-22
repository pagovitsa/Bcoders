'use client'
import { useState } from 'react'

const fields = [
  ['window', 'Available time', 95],
  ['slot', 'Each observation', 20],
  ['gap', 'Telescope adjustment', 5]
]

export default function Observatory() {
  const [result, show] = useState('Ready')
  const clear = () => show('Ready')

  function plan(event) {
    event.preventDefault()
    const form = event.currentTarget
    const error = form.querySelector(':invalid')
    if (error) {
      show('Invalid')
      error.focus()
      return
    }
    const [time, slot, gap] = fields.map(([id]) => form.elements[id].valueAsNumber)
    const n = Math.floor((time + gap) / (slot + gap))
    const left = time - n * slot - Math.max(0, n - 1) * gap
    show(`${n} slots | ${left} min left`)
  }

  return <form noValidate onSubmit={plan} onChange={clear} onReset={clear}>
    <h1>Observatory slots</h1>
    <p>Count full observations and spare minutes. Allow adjustment time only between observations.</p>
    <p>Use whole minutes. Only adjustment can be zero.</p>
    {fields.map(([id, label, value]) =>
      <label key={id}>{label} (min)
        <input data-testid={id} name={id} defaultValue={value}
          type="number" required min={id === 'gap' ? 0 : 1} />
      </label>
    )}
    <button data-testid="plan">Plan</button>
    <button type="reset" data-testid="reset">Reset</button>
    <output data-testid="result" aria-live="polite">{result}</output>
  </form>
}
