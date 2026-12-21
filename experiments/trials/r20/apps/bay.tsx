'use client'

import { useState } from 'react'

export default function Studio() {
  const [tiles, setTiles] = useState('73')
  const [slots, setSlots] = useState('24')
  const [sample, setSample] = useState(false)
  const x = Number(tiles), y = Number(slots)
  const badX = !Number.isInteger(x) || x < 1 || x > 900
  const badY = !Number.isInteger(y) || y < 2 || y > 80
  const capacity = y - Number(sample)
  const n = Math.ceil(x / capacity)
  const size = Math.floor(x / n)
  const larger = x % n
  const last = x - (n - 1) * capacity

  function load(start: number, end: number, count: number) {
    return <div className="row">
      <strong>{start === end ? start : `${start}–${end}`}</strong>
      <div className="rack" aria-hidden="true">
        {Array.from({ length: y }, (_, i) =>
          <i key={i} className={i < count ? 'tile' : i === capacity ? 'test' : ''} />
        )}
      </div>
      <b>{count}</b>
    </div>
  }

  return <main lang="el">
    <style>{`
      main{--ink:#372521;--clay:#ad3d1c;--rule:#ddcfc1;--paper:#fffdf7;
        background:#f4ede2;color:var(--ink);min-height:100vh;padding:clamp(20px,7vw,80px) 4%;
        font:16px/1.45 Arial,sans-serif;font-variant-numeric:tabular-nums}
      article{max-width:1024px;margin:auto}
      header{display:flex;align-items:center;gap:20px;margin-bottom:32px}
      header svg{width:clamp(56px,8vw,88px);flex:none}
      h1,h2,p{margin:0}
      h1{font:normal clamp(30px,5.6vw,64px)/1.1 Georgia,serif;letter-spacing:-.04em}
      header span{display:block;color:var(--clay);font-size:12px;letter-spacing:.14em;font-weight:700;margin-bottom:4px}
      h2{font-size:21px;letter-spacing:-.02em}
      .desk{display:grid;gap:24px;align-items:start}
      section,aside{background:var(--paper);border:1px solid var(--rule);border-radius:8px;overflow:hidden}
      section,.sheet,.totals{padding:clamp(18px,3vw,32px)}
      .head,.legend,.check{display:flex;align-items:center;gap:12px}
      .head{justify-content:space-between;flex-wrap:wrap}
      button{color:var(--clay);font:bold 14px Arial;background:none;cursor:pointer;border:none;
        padding:8px 0;display:flex;align-items:center;gap:6px}
      button:hover{text-decoration:underline}
      :focus-visible{outline:3px solid #00676a;outline-offset:3px}
      label{display:block;font-weight:600;margin-top:24px;cursor:pointer}
      small{font-weight:400;font-size:14px;color:#735d50;display:block}
      input[type=number]{display:block;border:1px solid #927f71;border-radius:4px;background:white;
        color:var(--ink);font:600 24px Arial;width:100%;margin-top:8px;padding:12px}
      input[aria-invalid=true]{border:2px solid #a12019}
      .check{border-top:1px solid var(--rule);padding-top:20px}
      input[type=checkbox]{width:24px;height:24px;accent-color:var(--clay);margin:0;cursor:pointer;flex:none}
      .totals{background:var(--ink);color:var(--paper);display:grid;grid-template-columns:1fr 1fr;
        font-weight:bold;gap:16px}
      .totals div+div{padding-left:clamp(16px,3vw,32px);border-left:1px solid #82645b}
      .totals b{display:block;font:normal clamp(52px,7vw,80px)/1 Georgia,serif;margin-bottom:8px;color:#ffbb83}
      .titles,.row{display:grid;grid-template-columns:84px 1fr 60px;align-items:center;
        gap:12px;border-bottom:1px solid var(--rule);padding:12px 0}
      .titles{color:#735d50;font-size:14px;grid-template-columns:auto auto;justify-content:space-between;margin-top:8px}
      .row strong{font-size:19px}
      .row b{font-size:28px;text-align:right}
      .rack{display:flex;gap:1px;height:26px}
      i{background:#e5ddd3;flex:1}
      .tile{background:var(--clay)}
      .test{background:linear-gradient(45deg,#165d5b 42%,#ffc48e 42% 58%,#165d5b 58%)}
      .sheet small{margin-top:8px;color:#165d5b}
      .legend{font-size:14px;margin:16px 0 24px;flex-wrap:wrap}
      .legend i{display:inline-block;width:12px;height:12px;margin-right:6px}
      p{border-left:3px solid var(--clay);padding-left:16px}
      [role=alert]{padding:24px;color:#9a2116;font-weight:bold}
      @media(min-width:820px){.desk{grid-template-columns:37% 1fr}}
      @media(max-width:540px){
        header{gap:12px;margin-bottom:20px}header span{font-size:10px;letter-spacing:.06em}
        .desk{gap:16px}.totals{font-size:14px}
        label{margin-top:16px}
        .row{grid-template-columns:1fr 1fr;gap:4px}
        .rack{grid-row:2;grid-column:1/-1;height:16px}
      }
    `}</style>
    <article>
      <header>
        <svg viewBox="0 0 84 84" aria-hidden="true">
          {[0,90,180,270].map(angle => <g key={angle} transform={`rotate(${angle} 42 42)`}>
            <path fill="#ad3d1c" d="M0 0h40v40H0z"/>
            <path fill="#ffc48e" d="M0 0a40 40 0 0 1 40 40A40 40 0 0 1 0 0"/>
            <circle fill="#372521" cx="20" cy="20" r="6"/>
          </g>)}
        </svg>
        <div><span>ΕΡΓΑΣΤΗΡΙΟ ΚΕΡΑΜΙΚΗΣ</span><h1>Πλάνο ψησίματος</h1></div>
      </header>
      <div className="desk">
        <section>
          <div className="head">
            <h2>Παρτίδα</h2>
            <button type="button" data-testid="reset" onClick={() => {
              setTiles('73')
              setSlots('24')
              setSample(false)
            }}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M2 2v5h5M2 7a6 6 0 1 1 1 5"/>
              </svg>Επαναφορά
            </button>
          </div>
          <label>Πλακίδια παραγγελίας<small>Από 1 έως 900</small>
            <input data-testid="x" type="number" step="1" min="1" max="900" required
              aria-invalid={badX} value={tiles} onChange={e => setTiles(e.target.value)}/>
          </label>
          <label>Θέσεις ανά ψήσιμο<small>Από 2 έως 80</small>
            <input data-testid="y" type="number" step="1" min="2" max="80" required
              aria-invalid={badY} value={slots} onChange={e => setSlots(e.target.value)}/>
          </label>
          <label className="check">
            <input data-testid="z" type="checkbox" checked={sample} onChange={e => setSample(e.target.checked)}/>
            <span>Δείγμα σε κάθε ψήσιμο<small>Δεσμεύει μία θέση κάθε φορά.</small></span>
          </label>
        </section>
        <aside aria-live="polite" aria-atomic="true">
          {badX || badY ? <div data-testid="error" role="alert">
            {badX && 'Δώσε ακέραιο από 1 έως 900 για τα πλακίδια. '}
            {badY && 'Δώσε ακέραιο από 2 έως 80 για τις θέσεις.'}
          </div> : <>
            <div className="totals">
              <div><b data-testid="main">{n}</b>Ελάχιστα ψησίματα</div>
              <div><b data-testid="secondary">{n * capacity - x}</b>Κενές θέσεις συνολικά</div>
            </div>
            <div className="sheet" data-testid="extra">
              <h2>Δελτίο φόρτωσης</h2>
              {sample && <small>Πρόσθεσε 1 δείγμα σε κάθε φόρτωση. Οι αριθμοί δεξιά αφορούν μόνο την παραγγελία.</small>}
              <div className="titles"><span>Ψήσιμο αρ.</span><span>Πλακίδια ανά ψήσιμο</span></div>
              {larger > 0 && load(1, larger, size + 1)}
              {load(larger + 1, n, size)}
              <div className="legend">
                <span><i className="tile"/>Πλακίδιο</span>
                <span><i/>Κενή θέση</span>
                {sample && <span><i className="test"/>Δείγμα</span>}
              </div>
              <p>{n === 1 ? 'Όλη η παραγγελία χωράει στον κλίβανο με μία φόρτωση.'
                : last < size ? `Έτσι το τελευταίο ψήσιμο έχει ${size} πλακίδια. Αν γέμιζες πρώτα τον κλίβανο, θα είχε ${last === 1 ? 'μόνο ένα' : last}.`
                : larger ? 'Η διαφορά στα φορτία είναι η μικρότερη δυνατή, μόλις ένα πλακίδιο.'
                : `Τα ${x} πλακίδια μοιράζονται ακριβώς σε ${n} ίσα φορτία.`}</p>
            </div>
          </>}
        </aside>
      </div>
    </article>
  </main>
}
