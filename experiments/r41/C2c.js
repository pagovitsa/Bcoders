'use client'
import { useState } from 'react'

const fields = [
  ['hikers', 'Number of hikers', 4],
  ['share', 'Order per hiker (mL)', 750],
  ['bottle', 'Bottle capacity (mL)', 500]
]

export default function ClubOrder() {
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
    const [hikers, share, bottle] = fields.map(([id]) => form.elements[id].valueAsNumber)
    const total = hikers * share
    show(`${total} mL / ${Math.ceil(total / bottle)} bottles`)
  }

  return <form noValidate onSubmit={plan} onInput={clear} onReset={clear}>
    <h1>Hiking club water order</h1>
    <p>Enter whole numbers above zero. Round up to full bottles once for the group.</p>
    {fields.map(([id, label, value]) =>
      <label key={id}>{label}
        <input data-testid={id} name={id} defaultValue={value}
          type="number" required min="1" />
      </label>
    )}
    <button data-testid="plan">Plan</button>
    <button type="reset" data-testid="reset">Reset</button>
    <output data-testid="result" aria-live="polite">{result}</output>
  </form>
}
