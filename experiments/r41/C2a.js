'use client'
import { useState } from 'react'

export default function PrintOrder() {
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
    const {pages, copies, sides} = form.elements
    const sheets = Math.ceil(pages.valueAsNumber / sides.value)
    show('Sheets ' + sheets * copies.valueAsNumber)
  }

  return <form noValidate onSubmit={plan} onChange={clear} onReset={clear}>
    <h1>Print order</h1>
    <p>Each copy starts on a fresh sheet. Enter whole numbers from 1 to 999.</p>
    {['pages', 'copies'].map(id =>
      <label key={id}>{id === 'pages' ? 'Pages per copy' : 'Copies'}
        <input data-testid={id} name={id} type="number" min="1" max="999" required />
      </label>
    )}
    <label>Print sides
      <select data-testid="sides" name="sides" defaultValue="1">
        <option value="1">Single-sided</option>
        <option value="2">Double-sided</option>
      </select>
    </label>
    <button data-testid="plan">Plan</button>
    <button type="reset" data-testid="reset">Reset</button>
    <output data-testid="result" aria-live="polite">{result}</output>
  </form>
}
