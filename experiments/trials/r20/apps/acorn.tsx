'use client'
import { useState } from 'react'

function plan(tiles: number, seats: number, sample: boolean) {
  const capacity = seats - Number(sample)
  const rounds = Math.ceil(tiles / capacity)
  return { capacity, rounds, empty: rounds * capacity - tiles }
}

function Results({tiles, seats, sample}: {tiles: number, seats: number, sample: boolean}) {
  const {capacity, rounds, empty} = plan(tiles, seats, sample)
  const last = capacity - empty
  const needed = rounds === 1 ? 0 : Math.ceil(tiles / (rounds - 1)) + Number(sample)
  const next = needed && needed <= 80 ? plan(tiles, needed, sample) : null
  const saved = next ? rounds - next.rounds : 0

  return <>
    <section className="firing">
      <div className="totals">
        <div><strong data-testid="main">{rounds}</strong>Ελάχιστα ψησίματα</div>
        <div><strong data-testid="secondary">{empty}</strong>Κενές θέσεις παραγωγής</div>
      </div>
      <div className="load">
        <h2>Τελευταίο ψήσιμο</h2>
        <div className="key">
          <small><i className="full"/>Πλακίδιο</small>
          <small><i/>Κενή θέση</small>
          {sample && <small><i className="sample"/>Δείγμα</small>}
        </div>
      </div>
      <div className="tiles" aria-hidden="true">
        {Array.from({length: seats}, (_, i) =>
          <i key={i} className={i < last ? 'full' : i < capacity ? '' : 'sample'} />)}
      </div>
      <p>{last} {last === 1 ? 'πλακίδιο' : 'πλακίδια'} · {empty} {empty === 1 ? 'κενή θέση' : 'κενές θέσεις'}</p>
      {sample && <small>Μία από τις {seats} θέσεις προορίζεται για δείγμα σε κάθε ψήσιμο.</small>}
    </section>
    <section className="compare" data-testid="extra">
      <div>
        <h2>{next ? `Κερδίζεις ${saved} ${saved === 1 ? 'ψήσιμο' : 'ψησίματα'}` : 'Ελάχιστος αριθμός ψησιμάτων'}</h2>
        {next ? <>Χρειάζεσαι καμίνι με τουλάχιστον <b>{needed} θέσεις</b>{sample && ' μαζί με το δείγμα'}. Με {needed - 1} θέσεις θα χρειαζόσουν πάλι {rounds} ψησίματα.</>
        : rounds === 1 ? 'Όλη η παρτίδα χωρά σε ένα ψήσιμο. Μεγαλύτερο καμίνι δεν μειώνει άλλο τα ψησίματα.'
        : <>Για λιγότερα ψησίματα χρειάζεσαι τουλάχιστον {needed} θέσεις{sample && ' μαζί με το δείγμα'}. Το όριο είναι 80 θέσεις.</>}
      </div>
      {next && <table>
        <thead><tr><th>Καμίνι</th><th>Θέσεις</th><th>Ψησίματα</th><th>Κενά</th></tr></thead>
        <tbody>
          <tr><th scope="row">Τωρινό</th><td>{seats}</td><td>{rounds}</td><td>{empty}</td></tr>
          <tr><th scope="row">Νέο</th><td>{needed}</td><td>{next.rounds}</td><td>{next.empty}</td></tr>
        </tbody>
      </table>}
    </section>
  </>
}

export default function Studio() {
  const [x, setX] = useState('73')
  const [y, setY] = useState('24')
  const [sample, setSample] = useState(false)
  const badX = !Number.isInteger(+x) || +x < 1 || +x > 900
  const badY = !Number.isInteger(+y) || +y < 2 || +y > 80

  return <main lang="el">
    <style>{css}</style>
    <header>
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="4" fill="currentColor"/>
        {[0,90,180,270].map(a => <path key={a} transform={`rotate(${a} 32 32)`} fill="#ffdfb6" d="M30 30Q6 30 6 6Q30 6 30 30M23 4H41L32 16Z"/>)}
      </svg>
      <div><b>ΕΡΓΑΣΤΗΡΙ ΚΕΡΑΜΙΚΗΣ</b><h1>Πλάνο ψησίματος</h1></div>
    </header>
    <article>
      <section className="inputs">
        <label>Πλακίδια παρτίδας <span>1–900</span>
          <input required data-testid="x" type="number" step="1" min="1" max="900" value={x} aria-invalid={badX} onChange={e => setX(e.target.value)}/>
        </label>
        <label>Θέσεις ανά ψήσιμο <span>2–80</span>
          <input required data-testid="y" type="number" step="1" min="2" max="80" value={y} aria-invalid={badY} onChange={e => setY(e.target.value)}/>
        </label>
        <label className="check"><input type="checkbox" data-testid="z" checked={sample} onChange={e => setSample(e.target.checked)}/>Κράτησε μία θέση για δείγμα σε κάθε ψήσιμο</label>
        <button data-testid="reset" onClick={() => {setX('73'); setY('24'); setSample(false)}}>↺ Επαναφορά</button>
      </section>
      <div className="results" aria-live="polite">
        {badX || badY ? <section role="alert" data-testid="error">
          Δώσε ακέραιες τιμές. {badX && 'Τα πλακίδια πρέπει να είναι από 1 έως 900. '}{badY && 'Οι θέσεις πρέπει να είναι από 2 έως 80.'}
        </section> : <Results tiles={+x} seats={+y} sample={sample}/>}
      </div>
    </article>
  </main>
}

const css = `
body{background:#f5efe5;color:#36251e;font:16px/1.45 Arial,sans-serif}
main{--clay:#a63d22;--line:#d8cab9;max-width:1040px;margin:auto;padding:clamp(20px,5vw,68px) 24px;font-variant-numeric:tabular-nums}
header,.load,.totals,.check,small{display:flex;align-items:center;gap:16px}
header{margin-bottom:32px;color:var(--clay)}
svg{width:64px}
header b{font-size:12px;letter-spacing:.16em}
h1,h2{margin:0;font: bold 26px/1.15 Georgia,serif}
h1{font-size:clamp(26px,5vw,48px);color:#36251e;letter-spacing:-.03em}
article{display:grid;grid-template-columns:34% 1fr;border:1px solid var(--line);background:#fffdf8}
.results{display:contents}
section{padding:32px}
label{display:block;font-weight:bold;margin-bottom:20px}
label span{float:right;color:#735d50;font-weight:400;font-size:14px}
input[type=number]{display:block;width:100%;margin-top:8px;font:bold 24px Arial;padding:12px;color:inherit;border:1px solid #9a8877;border-radius:4px}
input[aria-invalid=true]{border:2px solid #ae1313;background:#fff2ee}
.check{display:flex;font-weight:400;cursor:pointer;gap:12px}
input[type=checkbox]{accent-color:var(--clay);flex:none;width:24px;height:24px;margin:0}
button{font:inherit;color:var(--clay);cursor:pointer;padding:8px 0;background:none;border:none;text-decoration:underline;text-underline-offset:4px}
button:hover{color:#562115}
:focus-visible{outline:3px solid #205986;outline-offset:3px}
.firing{background:#50261e;color:#fff4e3}
.totals{gap:0;align-items:start}
.totals div{width:50%;padding-right:8px}
.totals div+div{padding:0 0 0 24px;border-left:1px solid #986756}
strong{display:block;font: bold clamp(52px,7vw,80px)/1.1 Georgia,serif;margin-bottom:8px;color:#ffbd83}
.load{border-top:1px solid #986756;padding-top:24px;margin:28px 0 16px;justify-content:space-between;flex-wrap:wrap;gap:8px}
.load h2{font:bold 18px Arial}
.tiles{display:grid;grid-template-columns:repeat(auto-fill, minmax(25px,1fr));gap:6px}
i{aspect-ratio:1;border:1px dashed #d0a394;border-radius:3px}
.full{background:#ffbd83;border:none;box-shadow:inset 0 -3px #d9774c}
.sample{background:repeating-linear-gradient(45deg,#fff3cf 0 3px,transparent 3px 6px);border:1px solid #fff3cf}
.key{display:flex;flex-wrap:wrap;gap:12px}
small{gap:6px}
small i{width:16px;flex:none}
p{margin:12px 0 4px}
.compare{grid-column:1/-1;display:flex;gap:32px;align-items:center;border-top:1px solid var(--line)}
.compare h2,[role=alert]{color:var(--clay);margin-bottom:12px}
table{border-collapse:collapse;min-width:52%;text-align:right}
th,td{padding:10px}
td:nth-child(3){font-weight:bold}
th:first-child{text-align:left}
thead{font-size:14px;color:#735d50}
tr{border-bottom:1px solid var(--line)}
tbody tr:last-child{background:#f9e4ce;color:#802c14;font-weight:bold}
@media(max-width:920px){section{padding:20px}article{grid-template-columns:300px 1fr}.compare{gap:20px}th,td{padding:8px 5px}}
@media(max-width:740px){article{display:block}.compare{display:grid}header{margin-bottom:20px}.check{margin-bottom:8px}}
@media(max-width:440px){main{padding:20px 12px}section{padding:16px}svg{width:44px}header b{font-size:10px}.totals div+div{padding-left:12px}.totals{font-size:14px}th,td,thead{font-size:13px;padding:8px 2px}.tiles{gap:3px;grid-template-columns:repeat(auto-fill,minmax(18px,1fr))}.key{width:100%}}
`
