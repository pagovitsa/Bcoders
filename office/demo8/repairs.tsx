"use client"

import { useEffect, useState } from "react"

const records = [{"id":1,"device":"Laptop","technician":"Άννα","status":"Ανοιχτή"},{"id":2,"device":"Laptop","technician":"Πέτρος","status":"Σε εξέλιξη"},{"id":3,"device":"Tablet","technician":"Άννα","status":"Σε εξέλιξη"}]
const selectors = [
  { id: "technician", label: "Τεχνικός", all: "Όλοι οι τεχνικοί" },
] as const
const choices = selectors.map(field => ({
  ...field,
  values: [...new Set(records.map(row => row[field.id]))]
}))
const empty = { search: "", technician: "" }
const storageKey = "bcoders.workshop.filters"
const normalize = (text: string) => text.trim().toLocaleLowerCase("el").normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "").replace(/ς/g, "σ")

function read() {
  const raw = localStorage.getItem(storageKey)
  if (raw === null) return empty
  const saved = JSON.parse(raw)
  if (typeof saved?.search !== "string") throw Error("filters")
  const filters = { ...empty, search: saved.search }
  for (const { id, values } of choices) {
    if (saved[id] && values.includes(saved[id])) filters[id] = saved[id]
  }
  return filters
}

export default function Studio() {
  const [filters, setFilters] = useState<typeof empty | null>(null)
  const [warning, setWarning] = useState("")
  const [readable, setReadable] = useState(false)

  useEffect(() => {
    try {
      setFilters(read())
      setReadable(true)
    } catch {
      setWarning("Η ανάγνωση απέτυχε. Τα φίλτρα ισχύουν μόνο μέχρι την ανανέωση.")
      setFilters(empty)
    }
  }, [])

  function update(next: typeof empty) {
    setFilters(next)
    if (!readable) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
      setWarning("")
    } catch {
      setWarning("Η νέα επιλογή δεν αποθηκεύτηκε σε αυτή τη συσκευή.")
    }
  }

  if (!filters) return <main aria-busy="true">Φόρτωση επισκευών…</main>
  const query = normalize(filters.search)
  const rows = records.filter(row =>
    normalize(row.device).includes(query) &&
    selectors.every(({ id }) => !filters[id] || row[id] === filters[id])
  )

  return <main data-ready="true">
    <style>{styles}</style>
    <div className="workshop">
      <header>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 7a6 6 0 0 1-7.5 7.5l-6.3 6.3a2.8 2.8 0 0 1-4-4l6.3-6.3A6 6 0 0 1 17 3l-4 4 4 4z"/>
        </svg>
        Εργαστήριο
      </header>
      <h1>Επισκευές</h1>
      <div role="search" aria-label="Φίλτρα επισκευών">
        <label>Συσκευή
          <input data-testid="search" type="search" placeholder="Αναζήτηση συσκευής"
            value={filters.search} onChange={event => update({ ...filters, search: event.target.value })} />
        </label>
        {choices.map(({ id, label, all, values }) =>
          <label key={id}>{label}
            <select data-testid={id} value={filters[id]}
              onChange={event => update({ ...filters, [id]: event.target.value })}>
              <option value="">{all}</option>
              {values.map(value => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
        )}
        <button data-testid="clear" onClick={() => update(empty)}>Καθαρισμός</button>
      </div>
      {warning && <p role="alert">{warning}</p>}
      <p className="summary" role="status">Αποτελέσματα <strong data-testid="count">{rows.length}</strong> από {records.length}</p>
      {rows.length === 0 ?
        <p data-testid="empty">Δεν βρέθηκαν επισκευές. Άλλαξε τα φίλτρα ή πάτησε «Καθαρισμός».</p> :
        <ul aria-label="Λίστα επισκευών">
          {rows.map(row =>
            <li key={row.id} data-testid={`row-${row.id}`}>
              <span className="number">#{row.id}</span>
              <strong>{row.device}</strong>
              <button data-testid={`tech-${row.id}`} aria-pressed={filters.technician === row.technician}
                onClick={() => update({ ...filters, technician: row.technician })}>{row.technician}</button>
              <span className="state">{row.status}</span>
            </li>
          )}
        </ul>
      }
    </div>
  </main>
}

const styles = `
  body { background:#f7f6f1; color:#152c32; font:1rem/1.5 system-ui,sans-serif }
  .workshop { max-width:66rem; margin:auto; padding:clamp(1rem,5vw,4rem); overflow-wrap:anywhere }
  header { display:flex; align-items:center; gap:.625rem; color:#17564e; font-weight:750 }
  h1 { font-size:clamp(2rem,5vw,3rem); margin:1.75rem 0 1.25rem; line-height:1.1 }
  [role=search] { display:flex; align-items:end; flex-wrap:wrap; gap:1rem }
  label { flex:1 1 10rem; min-width:0; font-size:.875rem; font-weight:650 }
  label:first-child { flex-basis:15rem }
  input, select, button { font:400 1rem/1.4 system-ui,sans-serif; min-height:2.875rem;
    color:inherit; border:1px solid #718183; border-radius:.4rem; background:white; padding:.5rem .75rem }
  input, select { display:block; width:100%; margin-top:.375rem }
  button { cursor:pointer; font-weight:600 }
  [data-testid=clear] { background:#17564e; color:white; border:0; padding-inline:1.25rem }
  [data-testid=clear]:hover { background:#0f403b }
  :focus-visible { outline:3px solid #ae4817; outline-offset:3px }
  .summary { margin:2rem 0 .75rem; color:#485f63; font-variant-numeric:tabular-nums }
  ul { margin:0; padding:0; list-style:none; border-top:2px solid #273c40 }
  li { display:grid; grid-template-columns:4rem 1fr 1fr 1fr; align-items:center; gap:.75rem;
    padding:1rem .5rem; border-bottom:1px solid #bdc9c6 }
  .number { color:#53666a; font-variant-numeric:tabular-nums }
  li strong { font-size:1.125rem }
  li button { justify-self:start; background:none; color:#17564e; border:0; text-decoration:underline;
    text-underline-offset:.25rem; text-decoration-thickness:1px; min-height:2.75rem; padding:.5rem }
  li button:hover { text-decoration-thickness:2px }
  .state { justify-self:end; text-align:center; color:#624220; background:#fae8c7; border-radius:.375rem;
    padding:.5rem .75rem; font-size:.875rem; font-weight:650 }
  [data-testid=empty], [role=alert] { padding:1rem; background:white; border-left:.25rem solid #ae4817 }
  @media(max-width:40rem) {
    [role=search] { display:grid; grid-template-columns:minmax(0,1fr); gap:.75rem }
    .summary { margin-top:1.25rem }
    li { grid-template-columns:auto minmax(0,1fr) minmax(0,1.35fr); padding:.75rem 0; gap:0 .5rem }
    li button { grid-column:2; justify-self:start; padding-inline:0 }
    .state { grid-area:1 / 3 / span 2 / 4; justify-self:end; padding-inline:.5rem }
  }
`
