export default function App({page,useStore}){
  const [value,save]=useStore()
  return <main>
    <nav>{Object.entries({home:'Workshop',item:'Book a time',finish:'Manage booking'}).map(([id,label])=>
      <a key={id} href={'#'+id} data-testid={id} aria-current={page===id?'page':undefined}>{label}</a>
    )}</nav>
    <p>Pottery class · <output id="booking" tabIndex={-1} data-testid="status" aria-live="polite">{value||'No booking'}</output></p>
    {page==='home'?<>
      <h1>Your first turn at the wheel</h1>
      <p>Centre a ball of clay, draw up the walls and trim the foot of a small bowl.</p>
      <p>Beginner pottery · 90 minutes · Clay and tools included</p>
      <a href="#item">View morning and afternoon sessions</a>
    </>:page==='item'?<>
      <h1>Choose a session</h1>
      <p>Each time books immediately. Pick another to move your place without cancelling first.</p>
      {['10:00','15:00'].map((time,i)=>
        <button key={time} data-testid={i?'late':'early'} aria-pressed={value===time} onClick={()=>save(time)}>{time}</button>
      )}
      {value&&<p><a href="#finish">Review your {value} session</a></p>}
    </>:<>
      <h1>Your workshop</h1>
      <p>{value?'Cancelling releases your place immediately.':'Choose a session to book a place.'}</p>
      <button data-testid="cancel" disabled={!value} onClick={()=>{
        save('')
        document.getElementById('booking').focus()
      }}>Cancel booking</button>
      <p><a href="#item">{value?'Move to another time':'See available times'}</a></p>
    </>}
  </main>
}
