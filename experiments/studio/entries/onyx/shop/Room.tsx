import { useState } from 'react'
import Lamp from './Lamp'

type Option = { model: number, finish: number, name: string, cents: number, left: number }
const titles = ['Επιτραπέζιο', 'Κρεμαστό']
const finishes = ['φυσικό', 'μαύρο']
const euros = new Intl.NumberFormat('el-GR', { style: 'currency', currency: 'EUR' })

function Interior({ table, pendant }: { table: Option, pendant: Option }) {
  return (
    <div aria-hidden="true" style={{
      position: 'relative', aspectRatio: '2', width: '100%', maxWidth: '40rem',
      background: 'linear-gradient(112deg, #f8efdf 15%, #e2d2be 60%, #cbb79f)',
    }}>
      <svg viewBox="0 0 600 300" style={{ display: 'block', width: '100%', height: 'auto' }}>
        <path d="M0 0H130L0 188ZM153 0H251L36 300H0V220Z" fill="#fffdf3" opacity=".54" />
        <path d="M341 239V143a83 83 0 0 1 166 0v96Z" fill="#c6ae98" opacity=".38" />
        <path d="M0 243H600V300H0Z" fill="#aa896e" />
        <path d="M0 239H600" stroke="#f8e6d3" strokeWidth="8" />
        <ellipse cx="383" cy="271" rx="185" ry="25" fill="#e9d8bd" />
        <ellipse cx="383" cy="271" rx="157" ry="19" fill="none" stroke="#b48f74" strokeWidth="3" />
        <path d="M291 293V243Q291 206 349 206H496Q554 206 554 243V293" fill="#7b705a" />
        <rect x="267" y="233" width="310" height="46" rx="21" fill="#93896f" />
        <path d="M288 257H555" stroke="#e2ceb0" opacity=".55" />
        <rect x="327" y="206" width="62" height="41" rx="9" fill="#af5636" transform="rotate(-11 327 206)" />
        <path d="M34 238H54L44 300H30ZM223 238H243L247 300H233Z" fill="#5b3b27" />
        <rect x="13" y="235" width="251" height="17" rx="7" fill="#795034" />
        <ellipse cx="138" cy="235" rx="125" ry="10" fill="#bb8659" />
      </svg>
      <div style={{ position: 'absolute', width: '44%', left: '1%', top: '21%' }}>
        <Lamp model={table.model} finish={table.finish} />
      </div>
      <div style={{ position: 'absolute', width: '52%', left: '44%', top: 0 }}>
        <Lamp model={pendant.model} finish={pendant.finish} />
      </div>
    </div>
  )
}

export default function Room({ options }: { options: ReadonlyArray<Option> }) {
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState<number[] | null>(null)

  function toggle() {
    if (!selected) {
      setSelected([0, 7].map((preferred, kind) => {
        if (options[preferred].left > 0) return preferred
        const available = options.findIndex(item => item.model % 2 === kind && item.left > 0)
        return available < 0 ? preferred : available
      }))
    }
    setOpen(value => !value)
  }

  const pair = selected?.map(index => options[index])
  return (
    <div className="aid">
      <button type="button" data-testid="bonus" aria-pressed={open} aria-expanded={open} onClick={toggle}>
        <svg aria-hidden="true" width="25" height="22" viewBox="0 0 25 22" fill="none" stroke="currentColor"
          strokeWidth="1.5" strokeLinejoin="round">
          <path d="M1 21V1H24V21M1 16H12V21M5 16V10Q5 6 8 6T11 10V16M18 1V5L14 10H22L18 5" />
          <circle cx="8" cy="11" r="1.5" />
        </svg>
        Δοκιμή στον χώρο <span aria-hidden="true">{open ? '−' : '+'}</span>
      </button>
      {open && selected && pair && (
        <div className="aid-body" data-testid="benefit">
          <figure>
            <Interior table={pair[0]} pendant={pair[1]} />
            <figcaption>Δείτε τα δύο φωτιστικά μαζί. Η εικόνα είναι ενδεικτική, χωρίς κλίμακα.</figcaption>
          </figure>
          <div className="pair">
            {titles.map((title, kind) => (
              <label key={title}>
                {title}
                <select value={selected[kind]} onChange={event => {
                  const index = Number(event.currentTarget.value)
                  setSelected(selected.map((current, i) => kind === i ? index : current))
                }}>
                  {options.map((item, index) => item.model % 2 === kind && (
                    <option key={index} value={index}>{item.name} · {finishes[item.finish]}</option>
                  ))}
                </select>
              </label>
            ))}
            <div role="status">
              <ul>
                {pair.map(item => (
                  <li key={item.model}>
                    {item.name} · {finishes[item.finish]} · {euros.format(item.cents / 100)} ·{' '}
                    {item.left ? `Υπόλοιπο ${item.left}` : <strong>Μη διαθέσιμο</strong>}
                  </li>
                ))}
              </ul>
              <strong>Τιμή ζεύγους {euros.format((pair[0].cents + pair[1].cents) / 100)}</strong> χωρίς μεταφορικά.
              {pair.some(item => item.left === 0) && <p>Το ζεύγος δεν είναι διαθέσιμο.</p>}
            </div>
            <p>Το υπόλοιπο εξαιρεί όσα έχετε στο καλάθι. Η δοκιμή δεν αλλάζει το καλάθι.</p>
          </div>
        </div>
      )}
    </div>
  )
}
