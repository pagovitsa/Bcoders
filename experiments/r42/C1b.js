export default function App({page,useStore}) {
  const [value,save]=useStore()
  const links={home:"Workshop",item:"Book a time",finish:"Manage booking"}
  return <main>
    <nav>{Object.entries(links).map(([k,label])=><a key={k} href={"#"+k} data-testid={k} aria-current={page===k?"page":undefined}>{label}</a>)}</nav>
    <h1 id={page} tabIndex={-1}>{page==="home"?"A first turn at the wheel":links[page]}</h1>
    <p>Your place · <output id="booking" data-testid="status" tabIndex={-1} aria-live="polite">{value||"No booking"}</output></p>
    {page==="home"?<>
      <p>Spend two hours centering clay and throwing a small bowl. We provide clay, tools and an apron.</p>
      <details><summary>Before you arrive</summary><p>Trim long nails and wear shoes you can rinse clean.</p></details>
      <a href="#item">See class times</a>
    </>:page==="item"?<>
      <p>Choose a start time to book instantly. Picking another time moves your booking.</p>
      {["10:00","15:00"].map((time,i)=><button key={time} aria-pressed={value===time} data-testid={i?"late":"early"} onClick={()=>save(time)}>{time}</button>)}
      {value&&<a href="#finish">Review your {value} class</a>}
    </>:<>
      <p>{value?"Keep your place while you look at other times.":"There is no class to cancel."}</p>
      <a href="#item">{value?"Change time":"View available times"}</a>
      <button data-testid="cancel" disabled={!value} onClick={()=>{
        save("")
        document.getElementById("booking").focus()
      }}>Cancel booking</button>
    </>}
  </main>
}
