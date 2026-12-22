export default function App({page,useStore}){
  const [value,save]=useStore()
  return <main>
    <nav aria-label="Workshop">
      <a data-testid="home" href="#home">Class</a>
      <a data-testid="item" href="#item">Book or switch</a>
      <a data-testid="finish" href="#finish">Manage</a>
    </nav>
    <p>Your wheel · <output data-testid="status" aria-live="polite">{value||'No booking'}</output></p>
    {page==='home'?<>
      <h1>Throw your first bowl</h1>
      <p>Learn to centre the clay, open the base and lift the walls. A potter guides each turn of the wheel.</p>
      <h2>Before class</h2>
      <p>Wear clothes you can get muddy. We supply the clay and tools.</p>
    </>:page==='item'?<>
      <h1>Choose a session</h1>
      <p>Each time books immediately. Pick the other time to switch without cancelling.</p>
      <button data-testid="early" aria-pressed={value==='10:00'} onClick={()=>save('10:00')}>10:00</button>
      <button data-testid="late" aria-pressed={value==='15:00'} onClick={()=>save('15:00')}>15:00</button>
      <p>{value?'Booked. Use Manage to cancel.':'Both sessions cover the same skills.'}</p>
    </>:<>
      <h1>Manage your session</h1>
      <p>{value?'Need a different time? Use Book or switch to keep your place until you choose.':'Use Book or switch to reserve a wheel.'}</p>
      <button data-testid="cancel" disabled={!value} onClick={()=>save('')}>Cancel booking</button>
    </>}
  </main>
}
