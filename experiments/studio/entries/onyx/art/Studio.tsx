'use client'

import { useEffect, useState } from 'react'
import Scene from './Scene'

const works = [
  {
    title: 'Στέμμα της σκιάς',
    line: 'Το φως που περισσεύει από την έκλειψη υφαίνει μια δεύτερη περιφέρεια.',
    note: 'Κράτησε το βλέμμα στο μαύρο χείλος του δίσκου καθώς αλλάζεις το βάθος. Θα δεις τις χρυσές ίνες να γράφουν καμπύλες γύρω από το ίδιο κενό. Πού τελειώνει η σκιά όταν το περίγραμμά της έχει τόσες πτυχές;',
    compare: 'Σύγκρινε το πλάτος της χρυσής στεφάνης με τη διάμετρο του σκοτεινού δίσκου.',
    glyph: <><circle cx="12" cy="12" r="7" /><circle cx="12" cy="12" r="10" strokeDasharray="1 3" /></>,
    ink: '#f5cb8d',
  },
  {
    title: 'Παλιρροϊκό πεδίο',
    line: 'Κάτω από τα άστρα, η θάλασσα σηκώνεται σε λεπτά φύλλα από φως.',
    note: 'Ακολούθησε μία μόνο γαλαζοπράσινη γραμμή από άκρη σε άκρη. Στις κορυφές ξεχωρίζει, για λίγο, από τις άλλες. Μετακίνησε το βάθος και δες πού οι γειτονικές καμπύλες μοιάζουν να γίνονται ένα σώμα.',
    compare: 'Βρες την ψηλότερη κορυφή σε κάθε εικόνα. Πόσος ουρανός μένει πάνω από το κύμα;',
    glyph: <path d="M1 9Q6 3 12 8T23 7M1 13Q6 7 12 12T23 11M1 17Q6 11 12 16T23 15" />,
    ink: '#86e4de',
  },
  {
    title: 'Βροχή από γυαλί',
    line: 'Για μια στιγμή ο ουρανός σπάει. Κάθε θραύσμα κρατά μια λοξή ακτίνα της αυγής.',
    note: 'Διάλεξε τη φωτεινή ακμή ενός ρόδινου κρυστάλλου. Με την αλλαγή του βάθους, τα κενά ανάμεσα στις αιχμές ξαναμοιράζουν τον ουρανό σε μικρότερα, σκοτεινά σχήματα. Δες πόσο από το σχέδιο ανήκει σε αυτά τα κενά.',
    compare: 'Κοίτα τα σκοτεινά διάκενα ανάμεσα στις αιχμές. Σε ποια εκδοχή ξεχωρίζεις πιο εύκολα κάθε θραύσμα;',
    glyph: <path d="M3 19 10 5 10 12ZM12 21 18 5 21 3 19 12Z" />,
    ink: '#ffb9cf',
  },
]

function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg aria-hidden="true" width="25" height="24" viewBox="0 0 25 24" fill="none" stroke="currentColor">
      <path d="M1 12H23M16 5L23 12 16 19" transform={back ? 'rotate(180 12 12)' : undefined} />
    </svg>
  )
}

export default function Studio() {
  const [work, setWork] = useState(0)
  const [depths, setDepths] = useState(() => works.map(() => 50))
  const [playing, setPlaying] = useState(false)
  const [notes, setNotes] = useState(false)
  const [study, setStudy] = useState(false)
  const piece = works[work]
  const depth = depths[work]

  function step(direction: number) {
    setWork(current => (current + direction + works.length) % works.length)
  }

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const syncMotion = () => setPlaying(!preference.matches)
    syncMotion()
    preference.addEventListener('change', syncMotion)
    return () => preference.removeEventListener('change', syncMotion)
  }, [])

  useEffect(() => {
    function navigate(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      const target = event.target
      if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, [role="textbox"]'))) return
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      step(event.key === 'ArrowLeft' ? -1 : 1)
    }
    window.addEventListener('keydown', navigate)
    return () => window.removeEventListener('keydown', navigate)
  }, [])

  return (
    <main className="perigee" lang="el">
      <header className="mast">
        <svg aria-hidden="true" width="42" height="38" viewBox="0 0 42 38" stroke="currentColor" fill="none">
          <circle cx="21" cy="19" r="13" />
          <ellipse cx="21" cy="19" rx="22" ry="6" transform="rotate(-35 21 19)" />
          <circle cx="37" cy="6" r="2" fill="currentColor" />
        </svg>
        Περίγειο
        <span>ΚΙΝΗΤΙΚΗ ΕΚΘΕΣΗ</span>
      </header>
      <div className="observatory">
        <div className="aperture">
          <Scene key={work} work={work} depth={depth} playing={playing} instance="hero" />
        </div>
        <section className="desk" aria-labelledby="piece-title">
          <nav aria-label="Έργα της έκθεσης">
            <button data-testid="prev" aria-label="Προηγούμενο έργο" aria-keyshortcuts="ArrowLeft"
              title="Προηγούμενο έργο · Αριστερό βέλος" onClick={() => step(-1)}><Arrow back /></button>
            {works.map((item, index) => (
              <button key={item.title} data-testid={'work-' + index} aria-pressed={work === index}
                title={item.title} aria-label={'0' + (index + 1) + ' · ' + item.title} onClick={() => setWork(index)}>
                <svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke={item.ink}>
                  {item.glyph}
                </svg>
                0{index + 1}
              </button>
            ))}
            <button data-testid="next" aria-label="Επόμενο έργο" aria-keyshortcuts="ArrowRight"
              title="Επόμενο έργο · Δεξί βέλος" onClick={() => step(1)}><Arrow /></button>
          </nav>
          <h1 id="piece-title" data-testid="title" aria-live="polite">{piece.title}</h1>
          <p className="line">{piece.line}</p>
          <div className="instruments">
            <button data-testid="motion" aria-pressed={playing}
              title={playing ? 'Παύση κίνησης' : 'Έναρξη κίνησης'}
              onClick={() => setPlaying(value => !value)}>
              <svg width="14" height="16" viewBox="0 0 14 16" fill="currentColor" aria-hidden="true">
                <path d={playing ? 'M2 1H5V15H2ZM9 1H12V15H9Z' : 'M2 1L14 8 2 15Z'} />
              </svg>
              Κίνηση
            </button>
            <div className="scale">
              <label htmlFor="depth">Βάθος <span aria-hidden="true">{depth} / 100</span></label>
              <input id="depth" data-testid="depth" type="range" min="0" max="100" step="1" value={depth}
                onChange={event => {
                  const value = event.currentTarget.valueAsNumber
                  setDepths(values => values.map((old, i) => i === work ? value : old))
                }} />
            </div>
          </div>
          <button className="reveal" data-testid="notes" aria-expanded={notes} aria-controls="curator"
            onClick={() => setNotes(value => !value)}>
            Σημείωμα επιμέλειας <span aria-hidden="true">{notes ? '−' : '+'}</span>
          </button>
          <p data-testid="note" id="curator" hidden={!notes}>{piece.note}</p>
          <button className="reveal" data-testid="bonus" aria-pressed={study} aria-expanded={study}
            onClick={() => setStudy(value => !value)}>
            Μελέτη βάθους <span aria-hidden="true">{study ? '−' : '+'}</span>
          </button>
          {study && (
            <section className="study" data-testid="benefit" aria-label="Στατική σύγκριση βάθους">
              <figure>
                <Scene work={work} instance="low" playing={false} depth={0} />
                <figcaption>Βάθος 0</figcaption>
              </figure>
              <figure>
                <Scene work={work} instance="high" playing={false} depth={100} />
                <figcaption>Βάθος 100</figcaption>
              </figure>
              <p>Τρέχον βάθος {depth}. {piece.compare}</p>
            </section>
          )}
        </section>
      </div>
    </main>
  )
}
