export default function App({page,useStore}){
  const [value,save]=useStore()
  return <main>
    <nav aria-label="Workshop">
      <a data-testid="home" href="#home" aria-current={page==="home"?"page":undefined}>Class</a>
      <a data-testid="item" href="#item" aria-current={page==="item"?"page":undefined}>Choose time</a>
      <a data-testid="finish" href="#finish" aria-current={page==="finish"?"page":undefined}>Manage booking</a>
    </nav>
    <p>Pottery workshop · <output id="time" tabIndex={-1} data-testid="status" aria-live="polite">{value||"No booking"}</output></p>
    {page==="home"?<>
      <h1>Throw your first bowl</h1>
      <p>From a lump of clay to a smooth rim, learn to centre, open and shape clay on the wheel. Beginners welcome.</p>
      <p>Choose a morning or afternoon class. You can change your time later.</p>
    </>:page==="item"?<>
      <h1>Choose a start time</h1>
      <p>Booking is immediate. Choosing another time replaces your slot.</p>
      {["10:00","15:00"].map((t,i)=><button key={t} data-testid={i?"late":"early"} aria-label={"Book "+t} aria-pressed={value===t} onClick={()=>save(t)}>{t}</button>)}
    </>:<>
      <h1>Manage your booking</h1>
      <p>{value?"Need a different slot? Use Choose time to switch without cancelling.":"Use Choose time to book a workshop."}</p>
      <button data-testid="cancel" disabled={!value} onClick={()=>{
        save("")
        document.getElementById("time").focus()
      }}>Cancel booking</button>
    </>}
  </main>
}
