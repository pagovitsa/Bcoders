"use client"
import {useId,useState} from 'react'

const fields=[
  ['Ημέρα παραλαβής','Πέμπτη','Παρασκευή','Σάββατο'],
  ['Προέλευση','Μέλη','Μαθήματα','Συνεργάτες'],
  ['Παρτίδα','Μικρή','Μεσαία','Μεγάλη']
] as const
const rules=[
  'Μαθήματα με μεσαία ή μεγάλη παρτίδα',
  'Παρασκευή ή Σάββατο με μικρή ή μεσαία παρτίδα',
  'Πέμπτη ή Παρασκευή για μέλη ή μαθήματα'
]
function matches([day=0,source=0,size=0]:number[]){
  return [source===1 && size>0,day>0 && size<2,day<2 && source<2]
}
export function decide(x:number[]):string{
  return ['Τρίτη πρωί','Τρίτη βράδυ','Δευτέρα πρωί'][matches(x).findIndex(Boolean)] ?? 'Δευτέρα βράδυ'
}

export default function Studio(){
  const id=useId()
  const [x,set]=useState([0,0,0])
  const answer=decide(x)
  const hit=matches(x)
  const change=(i:number,n:number)=>x.map((v,k)=>k===i?n:v)
  const alt=fields.flatMap(([label,...opts],i)=>opts.map((name,j)=>({
    label,name,next:change(i,j)
  }))).find(a=>decide(a.next)!==answer)

  return <main className="kiln" lang="el">
    <style>{`
      body{margin:0}
      .kiln{background:#f6f0e5;color:#28392f;font:16px/1.45 system-ui,sans-serif;min-height:100svh;display:grid;align-content:center;padding:32px 5%}
      .kiln,.kiln *{box-sizing:border-box;min-width:0}
      .kiln article{width:min(820px,100%);margin:auto}
      .kiln header,.kiln footer{display:flex;align-items:center;justify-content:space-between;gap:12px}
      .kiln svg{width:24%;flex:none}
      .kiln small{font-weight:750;color:#923f25;letter-spacing:.1em;font-size:12px}
      .kiln h1,.kiln output{font:normal clamp(31px,5vw,53px)/1.1 Georgia,serif;margin:8px 0}
      .kiln section{display:grid;grid-template-columns:1fr 1.1fr;background:#fffcf6;border:1px solid #d6cebe;border-radius:20px;margin:22px 0;overflow:hidden}
      .kiln form,.kiln aside{padding:clamp(20px,4vw,36px);display:grid;align-content:center;gap:16px}
      .kiln label,.kiln summary{font-weight:650;font-size:15px}
      .kiln select,.kiln button{cursor:pointer;color:inherit;background:none;font:inherit;min-height:44px}
      .kiln select{width:100%;margin-top:5px;border:1px solid #948f80;border-radius:8px;padding:8px;background:#fff}
      .kiln aside{background:#203f37;color:#fff9ed}
      .kiln aside small{color:#ffd39e}
      .kiln output{display:block;font-size:clamp(32px,4.2vw,42px)}
      .kiln button{border:0;text-decoration:underline;text-underline-offset:4px;padding:0 4px;font-weight:600}
      .kiln aside button{text-align:left;padding:14px;border:1px solid #91aa96;border-radius:10px;text-decoration:none}
      .kiln aside b{display:block;margin-top:6px;color:#ffd39e}
      .kiln button:hover,.kiln summary:hover{text-decoration:underline}
      .kiln :focus-visible{outline:3px solid currentColor;outline-offset:3px}
      .kiln footer{align-items:baseline;flex-wrap:wrap}
      .kiln details{flex:1 1 61%;font-size:15px}
      .kiln summary{cursor:pointer;padding:10px 0}
      .kiln ol{padding-left:22px}
      @media(max-width:680px){.kiln section{grid-template-columns:1fr}.kiln{padding-block:22px}.kiln svg{width:22%}}
    `}</style>
    <article>
      <header>
        <div><small>ΕΡΓΑΣΤΗΡΙΟ ΚΕΡΑΜΙΚΗΣ</small><h1>Η βάρδια του πηλού</h1></div>
        <svg viewBox="0 0 180 110" aria-hidden="true">
          <circle cx="112" cy="51" r="48" fill="#edb665"/>
          <path fill="#b65231" d="M37 9h43q-14 18 2 31 32 26-4 60H38Q2 66 34 40 50 27 37 9"/>
          <path stroke="#fff1d2" fill="none" strokeWidth="4" d="M29 52h58M23 63l12 12 12-12 12 12 12-12 12 12 9-10M29 84h56"/>
          <path fill="#203f37" d="M82 65h91q-6 28-34 31v5h-24v-5Q88 91 82 65"/>
          <path stroke="#203f37" strokeWidth="2" d="M9 102h165"/>
        </svg>
      </header>
      <section>
        <form>
          {fields.map(([label,...opts],i)=><div key={label}>
            <label htmlFor={id+i}>{label}</label>
            <select id={id+i} data-testid={'f'+i} value={x[i]}
              onChange={e=>set(change(i,Number(e.target.value)))}>
              {opts.map((opt,j)=><option key={opt} value={j}>{opt}</option>)}
            </select>
          </div>)}
        </form>
        <aside>
          <div><small>ΨΗΣΙΜΟ · ΕΠΟΜΕΝΗ ΕΒΔΟΜΑΔΑ</small>
            <output data-testid="answer" aria-live="polite">{answer}</output>
          </div>
          {alt && <button type="button" data-testid="alternative" onClick={()=>set(alt.next)}>
            {alt.label} · Δοκίμασε «{alt.name}»
            <b>→ {decide(alt.next)}</b>
          </button>}
        </aside>
      </section>
      <footer>
        <details>
          <summary>Πώς επιλέγεται ο κύκλος;</summary>
          Υπερισχύει ο πρώτος κανόνας που ισχύει.
          <ol>{rules.map((r,i)=><li key={r}>{r} · <strong>{hit[i]?'ισχύει':'δεν ισχύει'}</strong></li>)}</ol>
          {!hit.some(Boolean) && 'Ισχύει η προεπιλογή του εργαστηρίου.'}
        </details>
        <button type="button" data-testid="reset" onClick={()=>set([0,0,0])}>Επαναφορά</button>
      </footer>
    </article>
  </main>
}
