'use client'
import React from 'react'

export default function PrintOrder() {
  const [[result,note],show] = React.useState(['Ready'])
  const clear = () => show(['Ready'])
  function plan(e) {
    e.preventDefault()
    const {pages,copies,sides} = e.currentTarget.elements
    for (const field of [pages,copies]) {
      if (!field.validity.valid || !Number.isInteger(field.valueAsNumber)) {
        field.focus()
        return show(['Invalid','Enter a whole number from 1 to 999.'])
      }
    }
    const perCopy = Math.ceil(pages.value / sides.value)
    show(['Sheets ' + perCopy * copies.value, 'Sheets per copy · ' + perCopy])
  }
  return <main>
    <h1>Print order</h1>
    <p>Each copy starts on a fresh sheet.</p>
    <form noValidate onSubmit={plan} onReset={clear} onInput={clear}>
      {['pages','copies'].map(id =>
        <label key={id}>{id==='pages'?'Pages per copy':'Copies'}
          <input required type="number" min="1" max="999" name={id} data-testid={id}/>
        </label>)}
      <label>Printing
        <select name="sides" data-testid="sides" defaultValue="1">
          <option value="1">Single-sided</option>
          <option value="2">Double-sided</option>
        </select>
      </label>
      <button data-testid="plan">Plan</button>
      <button type="reset" data-testid="reset">Reset</button>
    </form>
    <output data-testid="result" aria-live="polite">{result}</output>
    {note && <p>{note}</p>}
  </main>
}
