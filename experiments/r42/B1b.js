export default function App({page,useStore}) {
  const [value,save]=useStore()
  const titles={home:"Clay workshop",item:"Book a time",finish:"My booking"}
  return <main>
    <nav aria-label="Workshop">
      {Object.keys(titles).map(id=><a key={id} href={"#"+id} data-testid={id}
        aria-current={page===id?"page":undefined}>{titles[id]}</a>)}
    </nav>
    <h1>{titles[page]}</h1>
    <p>Reserved time · <output data-testid="status" aria-live="polite">{value||"No booking"}</output></p>
    {page==="home"?<>
      <p>Pinch a cup from a single ball of clay. Learn to pull a handle and join it to the wall of your cup.</p>
      <details>
        <summary>What to bring</summary>
        <p>Wear sleeves you can roll up. We provide clay, tools and aprons.</p>
      </details>
    </>:page==="item"?<>
      <p>Choose a time to book instantly. Choosing another time moves your booking.</p>
      {["10:00","15:00"].map((time,i)=><button key={time} data-testid={i?"late":"early"}
        aria-pressed={value===time} onClick={()=>save(time)}>{time}</button>)}
    </>:<>
      <p>{value?"Your place is reserved. You can switch sessions without cancelling.":"Choose a session to reserve a place."}</p>
      <a href="#item">{value?"Change time":"View sessions"}</a>
      <button data-testid="cancel" disabled={!value} onClick={()=>save("")}>Cancel booking</button>
    </>}
  </main>
}
