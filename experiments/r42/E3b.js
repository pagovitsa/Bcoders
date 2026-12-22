export default function App({page,useStore}) {
  const [value,save]=useStore()
  const times=[["early","10:00","11:30"],["late","15:00","16:30"]]
  return <main>
    <nav>{[["home","The class"],["item","Book a wheel"],["finish","My booking"]].map(([id,name])=>
      <a key={id} href={"#"+id} data-testid={id} aria-current={page===id?"page":undefined}>{name}</a>
    )}</nav>
    <p>Start time · <output tabIndex={-1} data-testid="status" aria-live="polite">{value||"No booking"}</output></p>
    {page==="home"?<>
      <h1>Your first bowl</h1>
      <p>Learn to centre clay, open the form and lift the walls of a stoneware bowl on the potter’s wheel.</p>
      <p>90 minutes · Beginners welcome · Clay and firing included</p>
    </>:page==="item"?<>
      <h1>Choose a start time</h1>
      <p>{value?"Choosing another time moves your booking.":"Select a time to book instantly."}</p>
      {times.map(([id,start,end])=><section key={id}>
        <button data-testid={id} aria-pressed={value===start} onClick={()=>save(start)}>{start}</button>
        <span> Ends at {end}{value===start?" · Booked":""}</span>
      </section>)}
    </>:<>
      <h1>My booking</h1>
      {value?<p>Your wheel is reserved until {times.find(t=>t[1]===value)?.[2]}. Wear clothes you can get muddy.</p>
        :<p>Choose a start time to reserve your wheel.</p>}
      <button data-testid="cancel" disabled={!value} onClick={e=>{
        save("")
        e.currentTarget.closest("main").querySelector("output").focus()
      }}>Cancel booking</button>
    </>}
  </main>
}
