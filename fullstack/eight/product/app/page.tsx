'use client'

import type { Plant } from '@prisma/client'
import { useEffect, useState } from 'react'

export default function Garden() {
  const [plants, setPlants] = useState<Plant[] | null>(null)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  const remaining = plants?.filter(p => !p.watered).length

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

  async function water(id: string) {
    setPending(true)
    try {
      const response = await fetch('/api/plants', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, watered: true }),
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
        ? `Απομένουν ${remaining} από ${plants.length}` : 'Φόρτωση φυτών…'}</p>
    </header>
    {failed ? <p role="alert">Έλεγξε την αποθηκευμένη κατάσταση με <a href="/">ανανέωση</a>.</p> :
      plants && <ul aria-label="Φυτά" aria-busy={pending}>
        {plants.map(plant => <li key={plant.id}>
          <div>
            <strong>{plant.name}</strong>
            <span>Θέση {plant.bed}</span>
          </div>
          {plant.watered ? <span>Ποτισμένο</span> :
            <button disabled={pending} onClick={() => water(plant.id)}>Ποτίστηκε</button>}
        </li>)}
      </ul>}
  </main>
}
