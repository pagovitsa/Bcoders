export default function App({page,useStore}) {
  const [value,save]=useStore()
  const done=value.startsWith("Ordered ")
  const titles={home:"Tide Kiln",item:"Choose a piece",finish:done?"Order received":"Review order"}
  return <main>
    <nav>{Object.keys(titles).map(k=><a key={k} href={"#"+k} data-testid={k} aria-current={page===k?"page":undefined}>{titles[k]}</a>)}</nav>
    <h1 id={page} tabIndex={-1}>{titles[page]}</h1>
    <p>Your selection · <output id="choice" tabIndex={-1} data-testid="status" aria-live="polite">{value||"Empty"}</output></p>
    {page==="home"?<>
      <p>Two unique pieces from the last firing.</p>
      <p>Mug · Sea glass glaze, 280 ml</p>
      <p>Bowl · Speckled slip, 18 cm</p>
    </>:page==="item"?<>
      <p>{done?"Order complete.":"Switch pieces until you order."}</p>
      {["Mug","Bowl"].map(p=><button key={p} data-testid={p.toLowerCase()} aria-pressed={value.endsWith(p)} disabled={done} onClick={()=>save(p)}>{p}</button>)}
      {value&&!done&&<a href="#finish">Review {value}</a>}
    </>:<>
      <p>{done?"Thank you.":value?"Ordering is final.":"Select a piece first."}</p>
      {!done&&<a href="#item">{value?"Change piece":"Browse pieces"}</a>}
      <button data-testid="order" disabled={!value||done} onClick={()=>{
        save("Ordered "+value)
        document.getElementById("choice").focus()
      }}>Place order</button>
    </>}
  </main>
}
