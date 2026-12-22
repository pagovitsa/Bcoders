export default function App({page,useStore}){
 const [value,save]=useStore()
 const headline=<h1 data-testid="headline" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{value||'Courtyard House'}</h1>
 return <main>
 <header><strong>Lintel Studio</strong><small> Architecture / Cyclades</small></header>
 {page==='item'?<section>
 <h1>A room open to the sky</h1>
 <p>On Syros, two limestone wings shelter a courtyard from the north wind. The kitchen opens onto a long stone bench beneath a single olive tree.</p>
 <article>
 <h2>Project title</h2>
 <label htmlFor="title">Headline for the cover and project page</label>
 <input id="title" type="text" data-testid="edit" value={value} onChange={e=>save(e.target.value)} placeholder="Courtyard House" aria-describedby="hint"/>
 <p id="hint">Edits are saved on this device. Clear the field to restore the original title.</p>
 <button disabled={!value} onClick={e=>{
   save('')
   e.currentTarget.closest('article').querySelector('input').focus()
 }}>Restore title</button>
 </article>
 <a data-testid="preview" href="#finish">Preview project →</a>
 </section>:page==='finish'?<section>
 <small>01 / Residential</small>
 {headline}
 <p>Syros, Greece · A courtyard draws the afternoon light deep into a limestone house.</p>
 <nav><a data-testid="back" href="#home">← Studio</a><a href="#item">Edit title</a></nav>
 </section>:<section>
 <small>Selected work / 01</small>
 {headline}
 <p>Syros, Greece</p>
 <p>Our island houses begin with a study of wind, shade and the places people gather.</p>
 <a data-testid="project" href="#item">Explore the house →</a>
 </section>}
 </main>
}
