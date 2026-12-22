export default function App({page,useStore}) {
  const [value,save]=useStore()
  return <main>
    <header>
      <strong>Clay Room</strong>
      <nav>{[['home','Class'],['item','Times'],['finish','Booking']].map(([id,label])=>
        <a key={id} href={'#'+id} data-testid={id} aria-current={page===id?'page':undefined}>{label}</a>
      )}</nav>
      <p>Your place · <output data-testid="status" aria-live="polite">{value||'No booking'}</output></p>
    </header>
    {page==='home'?<>
      <h1>Throw your first bowl</h1>
      <p>Learn to centre the clay, pull a wall and shape a rim on the pottery wheel. We supply the tools and fire your bowl.</p>
      <p>Choose a session under Times. Both cover the same skills.</p>
    </>:page==='item'?<>
      <h1>{value?'Change session':'Book a session'}</h1>
      <p>Choosing a time books it immediately and replaces your previous time.</p>
      {[['early','10:00'],['late','15:00']].map(([id,time])=>
        <button key={id} data-testid={id} aria-pressed={value===time}
          onClick={()=>save(time)}>{time}</button>
      )}
      {value&&<p>Wrong time? Select the other session here. To cancel, open Booking.</p>}
    </>:<>
      <h1>Manage your booking</h1>
      <p>{value?'To switch sessions, use Times without cancelling. Cancel below to release your place immediately.':'Choose a session under Times to book or rebook.'}</p>
      <button data-testid="cancel" disabled={!value} onClick={()=>save('')}>Cancel booking</button>
    </>}
  </main>
}
