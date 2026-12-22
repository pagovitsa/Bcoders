'use client'

import type { Plant } from '@prisma/client'
import { useEffect, useRef, useState } from 'react'

export default function Garden() {
  const [plants, setPlants] = useState<Plant[] | null>(null)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  const [dryOnly, setDryOnly] = useState(false)
  const filter = useRef<HTMLInputElement>(null)
  const trigger = useRef<HTMLButtonElement | null>(null)
  const dry = plants?.filter(p => !p.watered) ?? []
  const visible = dryOnly ? dry : plants

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/plants', { cache: 'no-store', signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error()
        return response.json()
      })
      .then(setPlants)
      .catch(() => { if (!controller.signal.aborted) setFailed(true) })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (pending || !trigger.current) return
    const button = trigger.current
    trigger.current = null
    if (document.activeElement !== document.body) return
    if (button.isConnected) button.focus()
    else filter.current?.focus()
  }, [pending])

  async function changeWatering({ id, name, bed, watered }: Plant, button: HTMLButtonElement) {
    if (watered && !window.confirm(`Να αναιρεθεί το πότισμα για «${name}» στη θέση ${bed};`)) return
    trigger.current = document.activeElement === button ? button : null
    setPending(true)
    try {
      const response = await fetch('/api/plants', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, watered: !watered }),
      })
      if (!response.ok) throw new Error()
      const saved: Plant = await response.json()
      setPlants(previous => previous?.map(p => p.id === id ? saved : p) ?? null)
    } catch {
      setFailed(true)
    } finally {
      setPending(false)
    }
  }

  return <main>
    <header>
      <p>Κοινόχρηστος κήπος</p>
      <h1>Πότισμα</h1>
      <p role="status">{failed ? 'Η ενημέρωση διακόπηκε.' : plants
        ? `Απομένουν ${dry.length} από ${plants.length}` : 'Φόρτωση φυτών…'}</p>
    </header>
    {failed ? <p role="alert">Έλεγξε την αποθηκευμένη κατάσταση με <a href="/">ανανέωση</a>.</p> :
      visible && <>
        <label>
          <input ref={filter} type="checkbox" checked={dryOnly} onChange={event => setDryOnly(event.target.checked)} />
          Μόνο απότιστα
        </label>
        {visible.length === 0 && <p>{plants?.length ? 'Ποτίστηκαν όλα τα φυτά.' : 'Δεν υπάρχουν φυτά.'}</p>}
        <ul aria-label="Φυτά" aria-busy={pending}>
          {visible.map(plant => <li key={plant.id}>
            <div id={`plant-${plant.id}`}>
              <strong>{plant.name}</strong>
              <span>Θέση {plant.bed}</span>
              {plant.watered && <span>Ποτισμένο</span>}
            </div>
            <button disabled={pending} aria-describedby={`plant-${plant.id}`}
                    className={plant.watered ? 'undo' : undefined}
                    onClick={event => changeWatering(plant, event.currentTarget)}>
              {plant.watered ? 'Αναίρεση' : 'Ποτίστηκε'}
            </button>
          </li>)}
        </ul>
      </>}
  </main>
}
