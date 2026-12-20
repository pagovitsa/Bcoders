'use client'

import { useEffect, useState } from 'react'
import { Canvas } from './Canvas'

const works = [
  {
    title: 'Στεφάνη',
    caption: 'Μια λεπτή φλέβα χρυσού κυκλώνει τον μαύρο δίσκο. Στο νερό σπάει σε χίλια μικρά απογεύματα.',
    key: 'Ο κύκλος χαράζει το χείλος του δίσκου. Ο άξονας περνά από τα θραύσματα της αντανάκλασης.',
    note: 'Δοκίμασε να διαβάσεις την έκλειψη από κάτω προς τα πάνω. Το μάτι ενώνει τις ασύνδετες ψηφίδες του νερού ώσπου να συναντήσει, στον ουρανό, τη μία αδιάσπαστη καμπύλη.',
    mark: 'M12 2a9 9 0 1 0 .01 18A9 9 0 0 0 12 2ZM6 23h12',
  },
  {
    title: 'Άτλας σκόνης',
    caption: 'Λευκές κλωστές τεντώνονται από άστρο σε άστρο. Ανάμεσά τους το σκοτάδι αποκτά έδρες.',
    key: 'Τα τρίγωνα ορίζουν τις έδρες. Ακολούθησε τη ραχοκοκαλιά που συνδέει τους κύριους κόμβους.',
    note: 'Διάλεξε ένα γαλάζιο άστρο στην άκρη του ιστού και ακολούθησε το νήμα του προς τα μέσα. Σε ποιο σημείο παύεις να βλέπεις έναν χάρτη και αρχίζεις να βλέπεις έναν κρύσταλλο;',
    mark: 'M2 14 9 3l12 6-5 12ZM9 3l7 18M2 14 21 9',
  },
  {
    title: 'Μαγνητική νύχτα',
    caption: 'Λιλά και πράσινες πτυχές αιωρούνται πάνω από την κορυφογραμμή. Το βουνό κρατά την ανάσα του.',
    key: 'Οι καμπύλες δείχνουν την πορεία των κυμάτων. Οι κάθετες τομές μετρούν τις πτυχές του φωτός.',
    note: 'Κράτησε το βλέμμα εκεί που τελειώνει μια κορυφή. Η ακίνητη, κοφτή γραμμή της γίνεται μέτρο για το πόσο χαμηλά κατεβαίνει κάθε φορά η φωτεινή κουρτίνα.',
    mark: 'M2 9Q9-2 12 6T22 4M2 14Q9 3 12 11T22 9M2 19Q9 8 12 16T22 14',
  },
]

function step(index: number, offset: number) {
  return (index + offset + works.length) % works.length
}

function SymbolLine({ path }: { path: string }) {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
      <path d={path} />
    </svg>
  )
}

export default function Studio() {
  const [work, setWork] = useState(0)
  const [depths, setDepths] = useState(() => works.map(() => 50))
  const [playing, setPlaying] = useState(false)
  const [guides, setGuides] = useState(false)
  const [notes, setNotes] = useState(false)
  const current = works[work]

  useEffect(() => {
    const preference = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    const syncMotion = () => setPlaying(!preference?.matches)
    syncMotion()
    preference?.addEventListener?.('change', syncMotion)
    return () => preference?.removeEventListener?.('change', syncMotion)
  }, [])

  useEffect(() => {
    function navigate(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey ||
          event.shiftKey || event.metaKey) return
      const target = event.target
      if (target instanceof HTMLElement &&
          (target.isContentEditable || target.closest('input,textarea,select,[role="textbox"]'))) return
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      setWork(index => step(index, event.key === 'ArrowLeft' ? -1 : 1))
    }
    window.addEventListener('keydown', navigate)
    return () => window.removeEventListener('keydown', navigate)
  }, [])

  return (
    <main className="perigee" lang="el" data-work={work}>
      <header className="masthead">
        <svg aria-hidden="true" viewBox="0 0 48 40" width="44" height="38">
          <g fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="24" cy="20" r="13" />
            <ellipse cx="24" cy="20" rx="24" ry="7" transform="rotate(-32 24 20)" />
          </g>
          <circle cx="39" cy="5.5" r="3" fill="currentColor" />
        </svg>
        Περίγειο
        <span>ΝΥΧΤΕΡΙΝΕΣ ΣΠΟΥΔΕΣ</span>
      </header>

      <div className="gallery">
        <div className="stage" role="img" aria-label={current.title + '. ' + current.caption}>
          <Canvas work={work} depth={depths[work]} playing={playing} guides={guides} />
        </div>
        <section className="rail" aria-labelledby="work-title">
          <nav aria-label="Έργα">
            <button data-testid="prev" aria-label="Προηγούμενο έργο"
              onClick={() => setWork(index => step(index, -1))}>
              <SymbolLine path="M23 12H2m8-8-8 8 8 8" />
            </button>
            {works.map((item, index) => (
              <button key={item.title} data-testid={`work-${index}`} aria-pressed={work === index}
                aria-label={`0${index + 1} · ${item.title}`} title={item.title}
                onClick={() => setWork(index)}>
                <SymbolLine path={item.mark} />
                0{index + 1}
              </button>
            ))}
            <button data-testid="next" aria-label="Επόμενο έργο"
              onClick={() => setWork(index => step(index, 1))}>
              <SymbolLine path="M1 12h21M14 4l8 8-8 8" />
            </button>
          </nav>

          <h1 aria-live="polite" id="work-title" data-testid="title">{current.title}</h1>
          {guides ? (
            <p className="caption key" data-testid="benefit">
              <strong>Βάθος {depths[work]} · </strong>{current.key}
            </p>
          ) : <p className="caption">{current.caption}</p>}

          <div className="depth">
            <label htmlFor="depth">Βάθος</label>
            <output htmlFor="depth">{depths[work]} <span>/ 100</span></output>
            <input id="depth" data-testid="depth" type="range" min="0" max="100" step="1"
              value={depths[work]} onChange={event => {
                const depth = event.currentTarget.valueAsNumber
                setDepths(values => values.map((value, i) => i === work ? depth : value))
              }} />
          </div>

          <div className="switches">
            <button data-testid="motion" aria-pressed={playing}
              onClick={() => setPlaying(value => !value)}>
              <SymbolLine path={playing ? 'M7 4v16M16 4v16' : 'M6 4v16l13-8Z'} />
              {playing ? 'Παύση' : 'Κίνηση'}
            </button>
            <button data-testid="bonus" aria-pressed={guides} onClick={() => setGuides(value => !value)}>
              <SymbolLine path="M4 4h16v16H4ZM12 1v22M1 12h22M4 20 20 4" />
              Κατασκευή
            </button>
          </div>
          <button className="notes" data-testid="notes" aria-expanded={notes} aria-controls="reading"
            onClick={() => setNotes(value => !value)}>
            Σημείωμα
            <SymbolLine path={notes ? 'M4 12h16' : 'M4 12h16M12 4v16'} />
          </button>
          <div id="reading" hidden={!notes}>
            {notes && <p data-testid="note">{current.note}</p>}
          </div>
        </section>
      </div>
    </main>
  )
}
