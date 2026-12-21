'use client'
import {useState} from 'react'
import {solve as first} from './petrol'
import {solve as second} from './coral'

const shows=[
  {name:'Μικρού μήκους',sub:'Προβολές',works:['Άμπωτη','Αντίλαλος','Δίοδος','Ξέφωτο','Βροχή'],unit:'χρόνος'},
  {name:'Λευκή αίθουσα',sub:'Εκθέματα',works:['Ακτή','Εστία','Γυαλί','Ροή','Νήμα'],unit:'χώρος'},
  {name:'Δεύτερη λήψη',sub:'Ηχογράφηση',works:['Μυρτώ','Άρης','Ίριδα','Πέτρος','Ζωή'],unit:'ώρες'}
]
export default function Studio(){
  const [kind,pick]=useState(0)
  const [limit,change]=useState(10)
  const [side,slot]=useState(0)
  const show=shows[kind]
  const items=show.works.map((name,i)=>({name,cost:[4,3,7,5,2][i],value:[7,5,11,8,2][i],group:['Α','Β','Β','Γ','Α'][i]}))
  const {ids,tip}=[first,second][(side+kind)%2](kind,items,limit)
  const total=(key:'cost'|'value')=>ids.reduce((v,i)=>v+items[i][key],0)
  return <main>
    <header><b>bcoders / 07</b><span>Στούντιο επιλογών</span></header>
    <nav aria-label="Δραστηριότητα">{shows.map((s,i)=><button key={i} data-testid={'k'+i} aria-pressed={i===kind} onClick={()=>pick(i)}>{s.sub}</button>)}</nav>
    <h1>{show.name}</h1>
    <div className="split"><section>
      <label htmlFor="budget">Διαθέσιμο όριο · {show.unit} <strong>{limit}</strong></label>
      <input id="budget" type="range" min="0" max="16" value={limit} onChange={e=>change(Number(e.target.value))}/>
      <div className="sheet"><div className="row head"><span>Έργο</span><span>Κόστος</span><span>Αξία</span></div>
        {items.map(({name,cost,value,group},i)=><div className="row" data-active={ids.includes(i)} data-i={i} key={i}>
          <span>{ids.includes(i)?'✓':'–'} {name} <small> · {group}</small></span><span>{cost}</span><b>{value}</b></div>)}
      </div>
    </section>
    <aside><div className="stats" aria-live="polite"><div>Βαθμοί<strong data-testid="score">{total('value')}</strong></div><div>Χρήση<strong data-testid="used">{total('cost')}/{limit}</strong></div></div>
      <div className="choice">{['Α','Β'].map((m,i)=><button data-testid={'s'+i} key={m} aria-pressed={side===i} onClick={()=>slot(i)}>Ιδέα {m}</button>)}</div>
      <p data-testid="tip" aria-live="polite">{tip}</p></aside></div>
    <footer>Μετακίνησε το όριο για να δεις ποια έργα επιλέγονται και πόσο κοστίζει η εναλλακτική. Το γράμμα δίπλα στο έργο δείχνει την κατηγορία.</footer>
  </main>
}
