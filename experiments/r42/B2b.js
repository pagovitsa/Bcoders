export default function App({page,useStore}) {
  const [value,save]=useStore()
  const links={home:"Class",item:"Times",finish:"Booking"}
  return <main>
    <nav>{Object.entries(links).map(([id,label])=>
      <a key={id} href={"#"+id} data-testid={id} aria-current={page===id?"page":undefined}>{label}</a>
    )}</nav>
    <p>Wheel room · <output aria-live="polite" data-testid="status">{value||"No booking"}</output></p>
    {page==="home"?<>
      <h1>Your first clay bowl</h1>
      <p>Learn to centre a ball of clay, open the well and pull a smooth rim in one guided hour at the pottery wheel.</p>
      <a href="#item">{value?"Change time":"Pick a time"}</a>
    </>:page==="item"?<>
      <h1>Choose a session</h1>
      <p>Picking a time books it immediately and replaces your previous slot.</p>
      {["10:00","15:00"].map((time,i)=>
        <button key={time} data-testid={i?"late":"early"} aria-pressed={value===time}
          onClick={()=>save(time)}>{time}</button>
      )}
      {value&&<p><a href="#finish">Review booking</a></p>}
    </>:<>
      <h1>Your booking</h1>
      <p>{value?"Class ends at "+(value==="10:00"?"11:00":"16:00")+".":"Both sessions are open."}</p>
      <a href="#item">{value?"Switch session":"Book a session"}</a>
      <button data-testid="cancel" disabled={!value} onClick={()=>save("")}>Cancel booking</button>
    </>}
    <details>
      <summary>Before class</summary>
      <p>Trim long nails, remove rings and tie back your hair. Bring an old towel for the wheel.</p>
    </details>
  </main>
}
