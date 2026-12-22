export default function App({page,useStore}){
  const [value,save]=useStore()
  const views={home:"Clay workshop",item:"Book a time",finish:"Manage booking"}
  return <main>
    <nav aria-label="Workshop">
      {Object.entries(views).map(([id,title])=>
        <a key={id} href={"#"+id} data-testid={id}
          aria-current={page===id?"page":undefined}>{title}</a>)}
    </nav>
    <h1>{views[page]}</h1>
    <p>Your session · <output data-testid="status" aria-live="polite">{value||"No booking"}</output></p>
    {page==="home"?<>
      <h2>Throw your first cup</h2>
      <p>Learn to centre clay, open the form and pull a wall on the potter’s wheel. Beginners welcome.</p>
      <p>Choose the morning or afternoon class. Both cover the same skills.</p>
    </>:page==="item"?<>
      <p>{value?"Choose the other time to switch immediately. No need to cancel.":"Choose a time to book instantly."}</p>
      {["10:00","15:00"].map((time,i)=>
        <button key={time} data-testid={i?"late":"early"}
          aria-pressed={value===time} onClick={()=>save(time)}>{time}</button>)}
    </>:<>
      <p>{value?"To switch, use Book a time. Cancelling releases your place immediately.":"Use Book a time to reserve a place."}</p>
      <button data-testid="cancel" disabled={!value} onClick={()=>save("")}>
        {value?"Cancel "+value+" booking":"Cancel booking"}
      </button>
    </>}
  </main>
}
