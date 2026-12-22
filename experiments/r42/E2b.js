export default function App({page,useStore}) {
  const [value,save]=useStore()
  return <main>
    <header>
      <strong>Wheel Room</strong>
      <nav>
        <a data-testid="home" href="#home">The class</a>
        <a data-testid="item" href="#item">Book a seat</a>
        <a data-testid="finish" href="#finish">Manage</a>
      </nav>
      <output tabIndex={-1} data-testid="status" aria-live="polite">{value||'No booking'}</output>
    </header>
    {page==='home' ? <>
      <h1>Throw your first bowl</h1>
      <p>Start with a lump of clay. Learn to centre it, open the middle and draw up the walls on a potter’s wheel.</p>
      <h2>Before you come</h2>
      <p>Wear clothes you can get muddy. We supply the clay, tools and aprons.</p>
    </> : page==='item' ? <>
      <h1>{value?'Change your session':'Pick a session'}</h1>
      <p>Choosing a time books it immediately and replaces your previous seat.</p>
      {['10:00','15:00'].map((time,i)=><button key={time}
        data-testid={i?'late':'early'} aria-pressed={time===value}
        onClick={()=>save(time)}>{time}</button>)}
      {value&&<p>Your seat is reserved. Use Manage to cancel.</p>}
    </> : <>
      <h1>Your workshop</h1>
      <p>{value?'To switch times, choose another session under Book a seat.':'You have no upcoming sessions.'}</p>
      <button data-testid="cancel" disabled={!value} onClick={e=>{
        save('')
        e.currentTarget.closest('main').querySelector('output').focus()
      }}>Cancel booking</button>
    </>}
  </main>
}
