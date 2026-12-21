'use client'
import { useState } from 'react'

const runs = (n: number) => n === 1 ? '1 ψήσιμο' : n + ' ψησίματα'
const tiles = (n: number) => n === 1 ? '1 πλακίδιο' : n + ' πλακίδια'

export default function Studio() {
  const [x, setX] = useState('73')
  const [y, setY] = useState('24')
  const [z, setZ] = useState(false)
  const a = Number(x), b = Number(y), sample = Number(z)
  const badX = !Number.isInteger(a) || a < 1 || a > 900
  const badY = !Number.isInteger(b) || b < 2 || b > 80

  function plan() {
    const c = b - sample
    const n = Math.ceil(a / c)
    const small = Math.floor(a / n), more = a % n
    const last = a % c || c
    const needed = n === 1 ? b : Math.ceil(a / (n - 1)) + sample

    function row(start: number, end: number, count: number) {
      return <div className="row">
        <div className="line">
          <strong>{start === end ? 'Ψήσιμο ' + start : 'Ψησίματα ' + start + '–' + end}</strong>
          <span>{tiles(count)}{start < end && ' στο καθένα'}</span>
        </div>
        <div className="bar" aria-hidden="true" style={{
          gridTemplateColumns: 'repeat(' + b + ',1fr)', gap: b > 40 ? 1 : b > 24 ? 2 : 3
        }}>
          {Array.from({ length: b }, (_, i) =>
            <i key={i} className={i < count ? 'clay' : i === c ? 'sample' : ''} />)}
        </div>
      </div>
    }

    return <>
      <div className="results">
        <div><b data-testid="main">{n}</b>Ελάχιστα ψησίματα</div>
        <div><b data-testid="secondary">{n * c - a}</b>Κενές θέσεις παραγωγής συνολικά</div>
      </div>
      <div data-testid="extra" className="plan">
        <h2>Ισορροπημένη φόρτωση</h2>
        <p>{n === 1 ? 'Όλη η παρτίδα χωράει μαζί.' :
          last < small ? <>Αν γεμίσεις τα πρώτα ψησίματα, στο τελευταίο {last === 1 ? 'μένει' : 'μένουν'} {tiles(last)}. Με το παρακάτω μοίρασμα ψήνεις τουλάχιστον {tiles(small)} κάθε φορά.</> :
          more ? 'Τα φορτία διαφέρουν μόνο κατά ένα πλακίδιο.' : 'Ίδιο φορτίο σε κάθε ψήσιμο.'}</p>
        {more > 0 && row(1, more, small + 1)}
        {row(more + 1, n, small)}
        <div className="legend">
          <span><i className="clay"/>Πλακίδιο</span>
          <span><i/>Κενή θέση</span>
          {z && <span><i className="sample"/>Δείγμα</span>}
        </div>
        <div className="tip">
          {n === 1 ? 'Έχεις ήδη το ελάχιστο. Ακόμη και ένα πλακίδιο χρειάζεται ένα ψήσιμο.' :
            needed > 80 ?
              <>Κράτησε τα <strong>{runs(n)}</strong>. Ακόμη και με 80 θέσεις{z && ' και μία από αυτές για δείγμα'}, σε {runs(n - 1)} χωρούν το πολύ {tiles((80 - sample) * (n - 1))} από τα {a}.</> :
              <>Για λιγότερα ψησίματα χρειάζεσαι τουλάχιστον <strong>{needed} θέσεις</strong> ανά ψήσιμο{z && ' μαζί με το δείγμα'}. Με {needed - sample} θέσεις παραγωγής ολοκληρώνεις την παρτίδα σε <strong>{runs(Math.ceil(a / (needed - sample)))}</strong>.</>}
        </div>
      </div>
    </>
  }

  return <main>
    <style>{styles}</style>
    <header>
      <div className="brand">
        <svg viewBox="0 0 64 64" width="62" height="62" aria-hidden="true">
          <path fill="#ad4327" d="M1 63V32a31 31 0 0 1 62 0v31H52V32a20 20 0 0 0-40 0v31z"/>
          <path fill="#392739" d="M16 63V32a16 16 0 0 1 32 0v31z"/>
          <path fill="#ffb687" d="M32 57c-12 0-15-13-6-21q-1 6 3 6 6-5 3-16c9 6 20 29 0 31"/>
        </svg>
        <div><small>ΕΡΓΑΣΤΗΡΙΟ ΚΕΡΑΜΙΚΗΣ</small><h1>Πλάνο ψησίματος</h1></div>
      </div>
      <button type="button" data-testid="reset" onClick={() => {setX('73'); setY('24'); setZ(false)}}>
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M3 3v6h6M3 9a7 7 0 1 1 1 5"/></svg>
        Επαναφορά
      </button>
    </header>
    <div className="layout">
      <section>
        <h2>Η παρτίδα σου</h2>
        <label>Πλήθος πλακιδίων
          <input type="number" required min={1} max={900} step={1} data-testid="x" aria-invalid={badX} value={x} onChange={e => setX(e.target.value)}/>
          <span>Από 1 έως 900 πλακίδια</span>
        </label>
        <label>Θέσεις ανά ψήσιμο
          <input type="number" required min={2} max={80} step={1} data-testid="y" aria-invalid={badY} value={y} onChange={e => setY(e.target.value)}/>
          <span>Από 2 έως 80 θέσεις συνολικά</span>
        </label>
        <label className="check"><input type="checkbox" data-testid="z" checked={z} onChange={e => setZ(e.target.checked)}/>Δέσμευση μίας θέσης για δείγμα σε κάθε ψήσιμο</label>
      </section>
      <article aria-live="polite">
        {badX || badY ? <div role="alert" data-testid="error">Συμπλήρωσε ακέραιο αριθμό{badX && ' πλακιδίων από 1 έως 900'}{badX && badY && ' και ακέραιο αριθμό'}{badY && ' θέσεων από 2 έως 80'}.</div> : plan()}
      </article>
    </div>
  </main>
}

const styles = `
body{background:#f6f1e9;color:#392739;font:16px/1.45 Arial,sans-serif}
main{max-width:1120px;margin:auto;padding:clamp(16px,5vw,68px) 5%}
header,.brand,button,.line,.legend,.legend span,.check{display:flex;align-items:center;gap:12px}
header,.line{justify-content:space-between;flex-wrap:wrap}
header{margin-bottom:32px}
small{font-size:11px;font-weight:bold;letter-spacing:1.9px;color:#92371d}
h1,h2{margin:0;line-height:1.15}
h1{font: bold clamp(26px,4vw,47px)/1.15 Georgia,serif;letter-spacing:-.04em}
h2{font-size:21px;letter-spacing:-.5px}
button{font:bold 14px Arial;background:none;color:inherit;padding:12px 16px;border:1px solid #b5a59d;border-radius:32px;cursor:pointer;gap:7px}
button:hover{background:#fff}
:focus-visible{outline:3px solid #16716e;outline-offset:3px}
.layout{display:grid;grid-template-columns: minmax(265px,34%) 1fr;gap:24px;align-items:start}
section,article{background:#fffdfa;border-radius:18px;box-shadow:0 2px 6px #39273909,0 0 0 1px #e2d9d0}
section,.plan,.results,[role=alert]{padding:clamp(18px,3vw,32px)}
label{display:block;font-weight:bold;margin-top:27px}
label span,p,.legend{color:#65585e;font-weight:400;font-size:14px}
input[type=number]{display:block;width:100%;margin:7px 0 4px;padding:12px 14px;color:inherit;border:1px solid #af9f97;background:white;border-radius:8px;font:bold 24px Arial}
input:invalid,[role=alert]{color:#a12719;background:#fff0eb;border-color:currentColor}
.check{border-top:1px solid #ded5ce;padding-top:22px;cursor:pointer;font-size:15px}
input[type=checkbox]{accent-color:#ad4327;flex:none;width:22px;height:22px;margin:0;cursor:pointer}
article{overflow:hidden}
.results{background:#392739;color:#fff4ea;display:grid;grid-template-columns:1fr 1.15fr;font-size:15px;gap:16px}
.results div+div{padding-left:12%;border-left:1px solid #70586a}
b{display:block;font-size:50px;line-height:1.1;margin-bottom:7px}
.results div:first-child b{color:#ffb687}
p{margin:10px 0}
.row{margin-top:22px}
.line{font-size:15px;gap:4px}
.bar{display:grid;margin-top:8px;height:33px}
i{background:#eee8e0;border-radius:3px;box-shadow:inset 0 0 0 1px #39273918}
.clay{background:#bd4d2e}
.sample{background:repeating-linear-gradient(45deg,#392739 0 4px,#916a85 4px 6px)}
.legend{margin:16px 0 24px;flex-wrap:wrap;gap:8px 18px;font-size:13px}
.legend span{gap:6px}
.legend i{width:13px;height:13px}
.tip{font-size:15px;background:#ffecdb;padding:14px 18px;border-radius:10px;color:#672b19}
@media(max-width:780px){.layout{grid-template-columns:1fr}main{max-width:640px}header{margin-bottom:20px}.brand svg{width:40px}.results{font-size:14px}small{letter-spacing:1px}}
`
