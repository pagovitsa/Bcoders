'use client'
import {useState} from 'react'

export default function PrintPlanner() {
  const [[result,note],set] = useState(['Ready'])
  const clear = () => set(['Ready'])
  function plan(e) {
    e.preventDefault()
    const {pages,copies,sides} = e.currentTarget.elements
    const p = pages.valueAsNumber, c = copies.valueAsNumber
    if (![p,c].every(x => Number.isInteger(x) && x >= 1 && x <= 999))
      return set(['Invalid','Use whole numbers from 1 to 999.'])
    const per = Math.ceil(p / sides.value)
    set(['Sheets ' + per*c, per + ' per copy × ' + c +
      (sides.value === '2' && p%2 ? ' · One blank side per copy.' : '')])
  }
  return <main>
    <h1>Print order</h1>
    <p>Each copy starts on a fresh sheet.</p>
    <form noValidate onSubmit={plan} onReset={clear} onInput={clear}>
      {['pages','copies'].map(id => <label key={id}>
        {id === 'pages' ? 'Pages per copy' : 'Copies'}
        <input type="number" name={id} data-testid={id} min="1" max="999" required/>
      </label>)}
      <label>Printing
        <select name="sides" data-testid="sides">
          <option value="1">Single-sided</option>
          <option value="2">Double-sided</option>
        </select>
      </label>
      <button data-testid="plan">Plan</button>
      <button data-testid="reset" type="reset">Reset</button>
      <output data-testid="result">{result}</output>
      {note && <p>{note}</p>}
    </form>
  </main>
}
