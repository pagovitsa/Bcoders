export default function App({page,useStore}){
  const [value,save]=useStore()
  const pages={home:'Pottery workshop',item:'Book a session',finish:'Manage booking'}
  return <main>
    <nav>{Object.entries(pages).map(([id,label])=><a key={id} href={'#'+id} data-testid={id} aria-current={page===id?'page':undefined}>{label}</a>)}</nav>
    <h1>{pages[page]}</h1>
    <p>Your session · <output data-testid="status" aria-live="polite">{value||'No booking'}</output></p>
    {page==='home'&&<>
      <h2>Make a pinch pot</h2>
      <p>Start with a ball of clay. Shape a small bowl by hand and press a pattern into the rim.</p>
      <details><summary>What to bring</summary><p>Wear clothes you can get muddy. Clay and tools are included.</p></details>
    </>}
    {page==='item'&&<>
      <p>Choose a time to book instantly. Pick the other time to move your booking.</p>
      {['10:00','15:00'].map((time,i)=><button key={time} data-testid={i?'late':'early'} aria-pressed={value===time} onClick={()=>save(time)}>{time}</button>)}
    </>}
    {page==='finish'&&<>
      <p>{value?'Need a different time? Change it in Book a session without cancelling.':'Visit Book a session to choose a time.'}</p>
      <button data-testid="cancel" disabled={!value} onClick={()=>save('')}>Cancel booking</button>
    </>}
  </main>
}
