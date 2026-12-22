import rules from '../results.json'
import {approve} from '../engine.mjs'

export default async function Page({searchParams}) {
  const {facts='10101'} = await searchParams
  return <main style={{maxWidth:960,margin:'auto',padding:20}}>
    <small>BCODERS · R40 · ΕΡΓΑΣΤΗΡΙΟ</small>
    <h1>Έλεγχος κανόνων</h1>
    <p>Δώσε πέντε τιμές για τις συνθήκες A έως E. Το 1 σημαίνει ότι η συνθήκη ισχύει.</p>
    <form><label>Τιμές A–E <input name="facts" defaultValue={typeof facts==='string'?facts:''} required pattern="[01]{5}"/></label> <button>Έλεγχος</button></form>
    <div style={{overflowX:'auto'}}><table style={{width:'100%',textAlign:'left',borderSpacing:10}}>
      <thead><tr><th>Περίπτωση</th><th>Βάση</th><th>Εσωτερική</th><th>Εξωτερική</th></tr></thead>
      <tbody>{Object.entries(rules).map(([id,row])=><tr key={id} data-case={id}>
        <th scope="row">{id}</th>{['p','i','e'].map(k=><td key={k}>
          {approve(row[k].patterns,facts)?'Περνά':'Αναμονή'} · {row[k].correct}/32
        </td>)}
      </tr>)}</tbody>
    </table></div>
  </main>
}
