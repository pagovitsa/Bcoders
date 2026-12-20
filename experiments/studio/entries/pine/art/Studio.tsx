'use client'

import { useEffect, useState } from 'react'
import { Sky, reading } from './Sky'

const works = [
  {
    title: 'Χείλος φωτιάς',
    image: 'Ένας μαύρος δίσκος κρύβει σχεδόν ολόκληρο τον ήλιο. Από τη λεπτή λωρίδα που απομένει ξεπηδούν βελόνες χαλκού.',
    depth: 'Ο δίσκος μεγαλώνει και η αιχμή του φωτός στρέφεται δεξιόστροφα.',
    note: 'Κοίταξε το περίγραμμα από την πλευρά της σκιάς. Μια δεύτερη, λεπτότερη γραμμή προδίδει τον κύκλο που λείπει. Στην παύση οι ακτίνες μοιάζουν με χαρακιές πάνω σε φύλλο μετάλλου.',
    color: '#ffac72',
  },
  {
    title: 'Η πτυχή του νερού',
    image: 'Δύο κουρτίνες από πράσινο φως ενώνονται πάνω από τη χαράδρα. Στη λίμνη η ίδια ραφή ξηλώνεται σε μικρές οριζόντιες γραμμές.',
    depth: 'Η πτυχή του σέλαος κατεβαίνει προς την επιφάνεια της λίμνης.',
    note: 'Ακολούθησε το φωτεινό νήμα από αριστερά μέχρι το σημείο όπου γυρίζει πίσω. Η απότομη αλλαγή της πορείας του κάνει τον ουρανό να μοιάζει με ύφασμα που διπλώνει πάνω στον εαυτό του.',
    color: '#75f7d8',
  },
  {
    title: 'Κόκκινη βροχή',
    image: 'Το κόκκινο μετέωρο σκίζει το βαθύ μπλε. Τα λευκά θραύσματα γύρω του αφήνουν στο μάτι ένα δεύτερο, συντομότερο ίχνος.',
    depth: 'Η τροχιά του μετεώρου γίνεται πιο απότομη και το ίχνος του πλαταίνει.',
    note: 'Κράτησε το βλέμμα στη λευκή αιχμή. Τα λοξά σχήματα στις άκρες της εικόνας περνούν με διαφορετικές ταχύτητες. Έτσι η κεντρική βολίδα φαίνεται να πέφτει ακόμη κι όταν μένει στην ίδια θέση.',
    color: '#ff947b',
  },
]

function Emblem() {
  return <svg width="48" height="40" viewBox="0 0 48 40" fill="none" stroke="currentColor" aria-hidden="true">
    <circle cx="23" cy="20" r="14" />
    <ellipse cx="24" cy="20" rx="25" ry="7" transform="rotate(-32 24 20)" />
    <circle cx="37" cy="8" r="4" fill="var(--light)" stroke="var(--night)" strokeWidth="2" />
    <circle cx="23" cy="20" r="2" fill="currentColor" />
  </svg>
}

function Miniature({ index }: { index: number }) {
  return <svg width="44" height="32" viewBox="0 0 44 32" fill="none" aria-hidden="true">
    {index === 0 && <>
      <circle cx="22" cy="16" r="13" stroke="#fd7e43" strokeDasharray="28 6 22 3" />
      <path d="M17 7A10 10 0 1 1 21 26A10 10 0 0 0 17 7Z" fill="#ffb057" />
      <path d="M31 2L32 9L40 10L32 11L31 18L30 11L23 10L30 9Z" fill="#fff3ca" />
    </>}
    {index === 1 && <>
      <path d="M3 3H41V15Q6 26 26 12Q38 3 3 13Z" fill="#156373" />
      <path d="M3 13Q38 3 26 12Q6 26 41 15M3 24H41M19 27H31" stroke="#83ffdb" strokeWidth="1.5" />
    </>}
    {index === 2 && <>
      <path d="M3 24L26 1L11 21ZM20 31L40 7L30 23Z" fill="#637fff" />
      <path d="M10 28L13 19L40 2L18 26Z" fill="#ff5031" />
      <path d="M10 28L14 22L30 12L17 24Z" fill="#ffe5c7" />
    </>}
  </svg>
}

function Arrow({ back = false }: { back?: boolean }) {
  return <svg width="29" height="20" viewBox="0 0 29 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d={back ? 'M28 10H2L11 1M2 10L11 19' : 'M1 10H27L18 1M27 10L18 19'} />
  </svg>
}

const step = (direction: number) => (index: number) => (index + direction + works.length) % works.length

export default function Studio() {
  const [index, setIndex] = useState(0)
  const [depths, setDepths] = useState([50, 50, 50])
  const [playing, setPlaying] = useState(false)
  const [notes, setNotes] = useState(false)
  const [guides, setGuides] = useState(false)
  const work = works[index]
  const depth = depths[index]

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    setPlaying(!preference.matches)
    function reduceMotion() {
      if (preference.matches) setPlaying(false)
    }
    function navigate(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey || event.ctrlKey || event.metaKey) return
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      const target = event.target
      if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, [role="textbox"]'))) return
      event.preventDefault()
      setIndex(step(event.key === 'ArrowLeft' ? -1 : 1))
    }
    preference.addEventListener('change', reduceMotion)
    window.addEventListener('keydown', navigate)
    return () => {
      preference.removeEventListener('change', reduceMotion)
      window.removeEventListener('keydown', navigate)
    }
  }, [])

  function setDepth(value: number) {
    setDepths(current => current.map((d, i) => i === index ? value : d))
  }

  return <main className="perigee" lang="el" style={{ '--light': work.color } as React.CSSProperties}>
    <header>
      <div className="brand"><Emblem />Περίγειο</div>
      <span>Ψηφιακή έκθεση</span>
    </header>
    <div className="field">
      <Sky index={index} depth={depth} playing={playing} guides={guides} />
    </div>
    <section aria-labelledby="piece">
      <div className="folio">
        <span className="serial">0{index + 1} <span>/ 03</span></span>
        <span className="series">Νυχτερινή τομή</span>
        <button data-testid="prev" aria-label="Προηγούμενο έργο" aria-keyshortcuts="ArrowLeft"
          onClick={() => setIndex(step(-1))}><Arrow back /></button>
        <button data-testid="next" aria-label="Επόμενο έργο" aria-keyshortcuts="ArrowRight"
          onClick={() => setIndex(step(1))}><Arrow /></button>
      </div>
      <h1 id="piece" data-testid="title" aria-live="polite">{work.title}</h1>
      <p className="caption">{work.image}</p>
      <div className="depth">
        <label htmlFor="depth">Βάθος</label>
        <output htmlFor="depth">{depth} <span>/ 100</span></output>
      </div>
      <input id="depth" data-testid="depth" type="range" min="0" max="100" step="1" value={depth}
        aria-describedby="depth-effect" onChange={event => setDepth(event.currentTarget.valueAsNumber)}
        style={{ backgroundSize: depth + '% 2px, 100% 2px' }} />
      <p id="depth-effect">{work.depth}</p>
      <div className="actions">
        <button data-testid="motion" aria-pressed={playing} onClick={() => setPlaying(!playing)}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d={playing ? 'M2 1H6V15H2ZM10 1H14V15H10Z' : 'M3 0L15 8L3 16Z'} />
          </svg>
          {playing ? 'Παύση' : 'Κίνηση'}
        </button>
        <button data-testid="bonus" aria-pressed={guides} onClick={() => setGuides(!guides)}>
          <svg width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" fill="none" aria-hidden="true">
            <path d="M10 0V20M0 10H20M0 20L20 0" />
            <circle cx="10" cy="10" r="7" />
          </svg>
          Γραμμές κατασκευής
        </button>
      </div>
      {guides && <p className="reading" data-testid="benefit" role="status">{reading(index, depth)}</p>}
      <button className="notes" data-testid="notes" aria-expanded={notes} aria-controls="note"
        onClick={() => setNotes(!notes)}>Σημείωμα επιμέλειας<span aria-hidden="true">{notes ? '−' : '+'}</span></button>
      <p id="note" data-testid="note" hidden={!notes}>{work.note}</p>
    </section>
    <nav aria-label="Έργα της έκθεσης">
      {works.map((piece, i) => <button key={piece.title} aria-pressed={i === index}
        data-testid={'work-' + i} onClick={() => setIndex(i)}>
        <Miniature index={i} />
        {piece.title}
      </button>)}
    </nav>
  </main>
}
