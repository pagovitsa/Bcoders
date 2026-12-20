'use client'

import { useEffect, useState } from 'react'
import { Artwork } from './Artwork'

const works = [
  {
    title: 'Στέμμα',
    caption: 'Μια έκλειψη κρατά το φως στην άκρη της. Κάθε νήμα που ξεφεύγει γράφει για λίγο το περίγραμμα του ήλιου.',
    note: 'Δοκιμάστε να ακολουθήσετε μία μόνο κόκκινη ίνα από τη ρίζα της. Το μάτι χάνει το νήμα εκεί που το χρώμα ανοίγει προς το βερίκοκο. Στην επιστροφή, ο μαύρος δίσκος μοιάζει να έχει αποκτήσει βάρος.',
    readings: [
      'Ακολουθήστε τη μικρή ακτίνα ως το χείλος του δίσκου. Εκεί στριμώχνονται οι ρίζες των φωτεινών νημάτων.',
      'Η οριζόντια ακτίνα φτάνει στο χείλος του δίσκου. Ο διακεκομμένος κύκλος δείχνει μέχρι πού μπορούν να απλωθούν τα νήματα.',
      'Ο δίσκος απλώνεται πιο μακριά από το κέντρο. Ανάμεσα σε δύο διαδοχικούς οδηγούς ανοίγει μια ολόκληρη βεντάλια φωτός.',
    ],
  },
  {
    title: 'Παλίρροια',
    caption: 'Κάτω από τη σελήνη η θάλασσα χαράζεται ξανά και ξανά, με μια λεπτή ασημένια γραμμή.',
    note: 'Αφήστε για λίγο το βλέμμα στο κενό ανάμεσα σε δύο κύματα. Εκεί όπου οι χαράξεις πλησιάζουν, το γαλάζιο βαθαίνει. Εκεί όπου ανοίγουν, η νύχτα περνά ανάμεσά τους και γίνεται κι αυτή μέρος του νερού.',
    readings: [
      'Οι κυματισμοί μένουν κοντά στους άξονές τους. Κοιτάξτε τις τομές για να ξεχωρίσετε τις πυκνές στρώσεις του νερού.',
      'Σε κάθε τομή, διαβάστε την απόσταση της καμπύλης από τον άξονά της. Άλλο κύμα ανεβαίνει την ώρα που το διπλανό του κατεβαίνει.',
      'Οι κορυφές ξεμακραίνουν από τους άξονες. Στις τομές διακρίνεται πόσο ανοίγουν και τα κενά ανάμεσα στις στρώσεις.',
    ],
  },
  {
    title: 'Σμήνος',
    caption: 'Ψήγματα χρυσού γέρνουν μαζί στον ουρανό. Από μακριά οι τροχιές τους μοιάζουν με μία μόνο χειρονομία.',
    note: 'Ξεκινήστε από ένα μοναχικό άστρο στην περιφέρεια και διαβάστε τη σπείρα ανάποδα. Πλησιάζοντας στο κέντρο, τα σημεία πυκνώνουν ώσπου το βλέμμα παύει να τα μετρά και αρχίζει να τα ενώνει σε γραμμές.',
    readings: [
      'Οι στροφές της σπείρας μένουν κοντά. Ακολουθήστε έναν οδηγό μέσα στον πυρήνα για να ξεχωρίσετε τις τροχιές που συμπίπτουν στο μάτι.',
      'Ακολουθήστε τη σπείρα γύρω από τον πυρήνα. Η κλίση της κάνει το διάστημα ανάμεσα στις τροχιές να μοιάζει στενότερο στη μία διεύθυνση.',
      'Η σπείρα ξετυλίγεται. Στα εξωτερικά τόξα των οδηγών φαίνεται καθαρότερα πώς απομακρύνονται οι γειτονικές τροχιές.',
    ],
  },
]

function step(index: number, direction: number) {
  return (index + direction + works.length) % works.length
}

export default function Studio() {
  const [work, setWork] = useState(0)
  const [depths, setDepths] = useState(() => works.map(() => 50))
  const [autoPlay, setAutoPlay] = useState(false)
  const [override, setOverride] = useState<boolean | null>(null)
  const [construction, setConstruction] = useState(false)
  const [notes, setNotes] = useState(false)
  const playing = override ?? autoPlay
  const plate = works[work]
  const depth = depths[work]

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setAutoPlay(!preference.matches)
    sync()
    preference.addEventListener('change', sync)
    return () => preference.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    function navigate(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      if (event.target instanceof HTMLElement &&
          (event.target.isContentEditable || event.target.closest('input, textarea, select, [role="textbox"]'))) return
      const direction = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
      if (direction) {
        event.preventDefault()
        setWork(index => step(index, direction))
      }
    }
    window.addEventListener('keydown', navigate)
    return () => window.removeEventListener('keydown', navigate)
  }, [])

  return (
    <main className="perigee" data-plate={work} lang="el">
      <header className="mast">
        <div className="signature">
          <svg width="48" height="40" viewBox="0 0 48 40" fill="none" stroke="currentColor" aria-hidden="true">
            <circle cx="24" cy="20" r="13" />
            <ellipse cx="24" cy="20" rx="24" ry="7" transform="rotate(-32 24 20)" />
            <circle cx="37" cy="5.6" r="2.6" fill="currentColor" />
          </svg>
          Περίγειο
        </div>
        <nav aria-label="Έργα">
          {works.map(({ title }, index) => (
            <button key={title} data-testid={`work-${index}`} aria-pressed={work === index}
              onClick={() => setWork(index)}>
              <span>0{index + 1}</span> {title}
            </button>
          ))}
        </nav>
        <button className="motion" data-testid="motion" aria-pressed={playing}
          aria-label={playing ? 'Σε κίνηση · Παύση' : 'Σε παύση · Συνέχεια κίνησης'}
          onClick={() => setOverride(!playing)}>
          <span aria-hidden="true" />{playing ? 'Σε κίνηση' : 'Σε παύση'}
        </button>
      </header>

      <div className="exhibition">
        <div className="sky">
          <Artwork work={work} depth={depth} playing={playing} construction={construction} />
        </div>
        <section className="folio" aria-labelledby="plate-title">
          <div className="position">
            <span>ΕΡΓΟ &nbsp;0{work + 1} / 03</span>
            <div className="arrows">
              <button data-testid="prev" aria-label="Προηγούμενο έργο" onClick={() => setWork(step(work, -1))} />
              <button data-testid="next" aria-label="Επόμενο έργο" onClick={() => setWork(step(work, 1))} />
            </div>
          </div>
          <h1 id="plate-title" data-testid="title" aria-live="polite">{plate.title}</h1>
          <p className="caption">{plate.caption}</p>
          <div className="depth">
            <label htmlFor="depth">Βάθος</label>
            <output htmlFor="depth">{depth} <span>/ 100</span></output>
            <input id="depth" data-testid="depth" type="range" min="0" max="100" step="1" value={depth}
              style={{ backgroundSize: `${depth}% 2px, 100% 2px` }}
              onChange={event => {
                const value = event.currentTarget.valueAsNumber
                setDepths(values => values.map((old, index) => index === work ? value : old))
              }} />
          </div>
          <button className="fold" data-testid="bonus" aria-pressed={construction} aria-controls="reading"
            onClick={() => setConstruction(!construction)}>
            Σχέδιο κατασκευής <span aria-hidden="true">{construction ? '−' : '+'}</span>
          </button>
          <p className="reading" data-testid="benefit" id="reading" hidden={!construction}>
            <b>{plate.title} · Βάθος {depth}</b>
            {plate.readings[depth < 34 ? 0 : depth < 67 ? 1 : 2]}
          </p>
          <button className="fold" data-testid="notes" aria-expanded={notes} aria-controls="note"
            onClick={() => setNotes(!notes)}>
            Σημείωμα επιμέλειας <span aria-hidden="true">{notes ? '−' : '+'}</span>
          </button>
          <p className="reading" data-testid="note" id="note" hidden={!notes}>{plate.note}</p>
        </section>
      </div>
    </main>
  )
}
