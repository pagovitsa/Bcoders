'use client'
import {useState} from 'react'

export default function WaterOrder() {
  const [[result,note],set] = useState(['Ready'])
  const clear = () => set(['Ready'])
  const fields = [['hikers','Hikers (people)',4],['share','Order per hiker (mL)',750],['bottle','Bottle capacity (mL)',500]]
  function plan(e) {
    e.preventDefault()
    const values = fields.map(([id]) => e.currentTarget.elements[id].valueAsNumber)
    if (!values.every(x => Number.isInteger(x) && x > 0))
      return set(['Invalid','Enter a positive whole number in every field.'])
    const [people,share,size] = values
    const total = people*share
    const count = Math.ceil(total/size)
    const spare = count*size - total
    set([total + ' mL / ' + count + ' bottles',
      spare ? spare + ' mL spare capacity in the last bottle.' : 'All bottles exactly full.'])
  }
  return <main>
    <h1>Hiking club water order</h1>
    <p>Pack the group’s full order together.</p>
    <form noValidate onSubmit={plan} onInput={clear} onReset={clear}>
      {fields.map(([id,label,value]) => <label key={id}>
        {label}
        <input type="number" name={id} data-testid={id} defaultValue={value} min="1" required/>
      </label>)}
      <button data-testid="plan">Plan</button>
      <button data-testid="reset" type="reset">Reset</button>
      <output data-testid="result" aria-live="polite">{result}</output>
      {note && <p>{note}</p>}
    </form>
  </main>
}
