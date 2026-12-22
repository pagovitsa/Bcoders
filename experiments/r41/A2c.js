'use client'
import React from 'react'

const fields = [
  ['hikers','Hikers',4],
  ['share','Order per hiker (mL)',750],
  ['bottle','Bottle capacity (mL)',500]
]

export default function ClubOrder() {
  const [[result,note],show] = React.useState(['Ready'])
  const clear = () => show(['Ready'])
  function plan(e) {
    e.preventDefault()
    const inputs = fields.map(([id]) => e.currentTarget.elements[id])
    const invalid = inputs.find(i => !i.validity.valid || !Number.isInteger(i.valueAsNumber))
    if (invalid) {
      invalid.focus()
      return show(['Invalid','Enter a whole number of 1 or more.'])
    }
    const [people,share,size] = inputs.map(i => i.valueAsNumber)
    const total = people * share
    const count = Math.ceil(total / size)
    show([total + ' mL / ' + count + ' bottles',
      count * size - total + ' mL spare capacity'])
  }
  return <main>
    <h1>Hiking club water order</h1>
    <p>Pack the group order together to share bottle space.</p>
    <form noValidate onSubmit={plan} onInput={clear} onReset={clear}>
      {fields.map(([id,label,value]) =>
        <label key={id}>{label}
          <input name={id} data-testid={id} defaultValue={value}
            type="number" min="1" required/>
        </label>)}
      <button data-testid="plan">Plan</button>
      <button type="reset" data-testid="reset">Reset</button>
    </form>
    <output data-testid="result" aria-live="polite">{result}</output>
    {note && <p>{note}</p>}
  </main>
}
