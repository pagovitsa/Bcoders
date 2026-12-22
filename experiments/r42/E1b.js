export default function App({page,useStore}){
 const [value,save]=useStore()
 return <main>
 <header><strong>Clay Room / Workshops</strong>
 <nav>{['home','item','finish'].map((id,i)=><a key={id} data-testid={id} href={'#'+id} aria-current={page===id?'page':undefined}>{['Class','Times','My booking'][i]}</a>)}</nav>
 <output tabIndex={-1} aria-live="polite" data-testid="status">{value||'No booking'}</output>
 </header>
 {page==='item'?<section>
 <h1>Pick a session</h1>
 <p>A tap books your seat immediately. Pick the other time to switch.</p>
 {['10:00','15:00'].map((t,i)=><article key={t}>
 <h2>{i?'Afternoon':'Morning'}</h2>
 <button data-testid={i?'late':'early'} aria-pressed={value===t} onClick={()=>save(t)}>{t}</button>
 <p>{value===t?'Booked · ':''}Ends at {i?'16:30':'11:30'}</p>
 </article>)}
 <a href="#finish">Review booking →</a>
 </section>:page==='finish'?<section>
 <h1>{value?'Your class':'No session reserved'}</h1>
 {value&&<p>Hand building · {value} · Wear clothes that can get muddy.</p>}
 <button data-testid="cancel" disabled={!value} onClick={e=>{
   save('')
   e.currentTarget.closest('main').querySelector('output').focus()
 }}>Cancel booking</button>
 <p><a href="#item">{value?'Switch times':'Choose a time'} →</a></p>
 </section>:<section>
 <h1>From a pinch of clay</h1>
 <p>Make your first bowl by hand. Learn to pinch the walls thin, smooth the rim and press a leaf into the clay.</p>
 <p>90 minutes · Beginners welcome · Materials included</p>
 <a href="#item">Find a session →</a>
 </section>}
 </main>
}
