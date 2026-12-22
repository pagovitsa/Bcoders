export default function App({page,useStore}) {
  const [value,save]=useStore()
  const links={home:"Workshop",item:"Book a time",finish:"Manage booking"}
  return <main>
    <nav>{Object.entries(links).map(([id,label])=>
      <a key={id} href={"#"+id} data-testid={id} aria-current={page===id?"page":undefined}>{label}</a>
    )}</nav>
    <p>Session · <output data-testid="status" aria-live="polite">{value||"No booking"}</output></p>
    {page==="home" ? <>
      <h1>Throw your first bowl</h1>
      <p>Learn to centre the clay, open a well and draw up the walls of a stoneware bowl.</p>
      <p>90 minutes · Beginners welcome · Clay and firing included</p>
      <details><summary>What to bring</summary>Wear clothes you can get muddy. We provide tools and aprons.</details>
    </> : page==="item" ? <>
      <h1>Choose a session</h1>
      <p>Booking is immediate. Choosing another time moves your booking.</p>
      {Object.entries({early:"10:00",late:"15:00"}).map(([id,time])=>
        <button key={id} data-testid={id} aria-pressed={time===value} onClick={()=>save(time)}>{time}</button>
      )}
    </> : <>
      <h1>Manage your booking</h1>
      <p>{value?"Need to move your session? Choose another time under Book a time.":"Choose a time to reserve your wheel."}</p>
      <button data-testid="cancel" disabled={!value} onClick={()=>save("")}>Cancel booking</button>
    </>}
    {value&&<p>Arrive by {value==="10:00"?"09:50":"14:50"} to put on your apron and set up your wheel.</p>}
  </main>
}
