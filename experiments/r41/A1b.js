'use client'
import {useState} from 'react'

export default function Observatory() {
  const [[result,note],set] = useState(['Ready'])
  const clear = () => set(['Ready'])
  const fields = [['window','Available time',95],['slot','One observation',20],['gap','Telescope adjustment',5]]
  function plan(e) {
    e.preventDefault()
    const values = fields.map(([id]) => e.currentTarget.elements[id].valueAsNumber)
    const [w,s,g] = values
    if (!values.every(Number.isInteger) || w <= 0 || s <= 0 || g < 0)
      return set(['Invalid','Enter whole minutes. Only adjustment can be zero.'])
    const n = Math.floor((w+g)/(s+g))
    const adjustment = Math.max(n-1,0)*g
    const left = w - n*s - adjustment
    set([n + ' slots | ' + left + ' min left',
      'One more observation needs ' + (s + (n ? g : 0) - left) + ' extra min.'])
  }
  return <main>
    <h1>Observatory slots</h1>
    <p>Count full observations and unused time. Adjust only between slots.</p>
    <form noValidate onSubmit={plan} onReset={clear} onInput={clear}>
      {fields.map(([id,label,value]) => <label key={id}>
        {label} (min)
        <input type="number" name={id} data-testid={id} defaultValue={value}
          min={id === 'gap' ? 0 : 1} required/>
      </label>)}
      <button data-testid="plan">Plan</button>
      <button data-testid="reset" type="reset">Reset</button>
      <output data-testid="result">{result}</output>
      {note && <p>{note}</p>}
    </form>
  </main>
}
