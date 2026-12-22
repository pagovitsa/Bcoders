export default function App({page,useStore}){
  const [value,save]=useStore()
  return <main>
    <header>
      <strong>Clay Room</strong>
      <nav aria-label="Workshop">
        {['home','item','finish'].map((id,i)=>
          <a key={id} href={'#'+id} data-testid={id} aria-current={id===page?'page':undefined}>
            {['The class','Choose time','Manage booking'][i]}
          </a>)}
      </nav>
      <p>Your session · <output data-testid="status" aria-live="polite">{value||'No booking'}</output></p>
    </header>
    {page==='home'?<section>
      <h1>Throw your first cup</h1>
      <p>Centre a ball of stoneware on the wheel, draw up the walls and trim the foot with a wire.</p>
      <h2>Before class</h2>
      <p>Wear sleeves you can roll up. We provide clay, tools and an apron.</p>
    </section>:page==='item'?<section>
      <h1>Choose a session</h1>
      <p>Choosing a time books it immediately. Switching times releases your previous spot.</p>
      {['10:00','15:00'].map((time,i)=>
        <button key={time} data-testid={i?'late':'early'} aria-pressed={value===time}
          onClick={()=>save(time)}>{time}</button>)}
      {value&&<p>Booked. Visit Manage booking to cancel.</p>}
    </section>:<section>
      <h1>Manage booking</h1>
      <p>{value?'To switch sessions, use Choose time. Cancelling releases your spot immediately.':'Use Choose time to book a session.'}</p>
      <button data-testid="cancel" disabled={!value} onClick={()=>save('')}>Cancel booking</button>
    </section>}
  </main>
}
