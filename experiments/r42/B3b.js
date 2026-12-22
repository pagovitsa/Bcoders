export default function App({page,useStore}){
  const [value,save]=useStore()
  const titles={home:'Clay workshop',item:'Book a session',finish:'Manage booking'}
  return <main>
    <nav aria-label="Workshop">
      {Object.keys(titles).map(k=><a key={k} href={'#'+k} data-testid={k} aria-current={page===k?'page':undefined}>{titles[k]}</a>)}
    </nav>
    <h1>{titles[page]}</h1>
    <p>Your start time</p>
    <output data-testid="status" role="status" aria-live="polite">{value||'No booking'}</output>
    {page==='home'?<>
      <p>Turn a ball of clay into a small bowl in your first hour at the wheel.</p>
      <details>
        <summary>What to bring</summary>
        <p>Wear clothes you can get muddy. We supply the clay, tools and aprons.</p>
      </details>
      <a href="#item">{value?'Change time':'Choose a time'}</a>
    </>:page==='item'?<>
      <p>Select a time to book immediately. A new time replaces the old one.</p>
      {['10:00','15:00'].map((time,i)=><button key={time} aria-pressed={value===time} data-testid={i?'late':'early'} onClick={()=>save(time)}>{time}</button>)}
      {value&&<p>Booked until {value==='10:00'?'11:00':'16:00'}. <a href="#finish">Review booking</a></p>}
    </>:<>
      <p>{value?'Cancel to release your place, or change the time directly.':'You have no session to cancel.'}</p>
      <button data-testid="cancel" disabled={!value} onClick={()=>save('')}>Cancel booking</button>
      <a href="#item">{value?'Change time':'Book a session'}</a>
    </>}
  </main>
}
