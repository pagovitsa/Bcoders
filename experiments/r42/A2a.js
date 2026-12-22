export default function App({page,useStore}) {
  const [value,save]=useStore()
  const ordered=value.startsWith("Ordered ")
  const pieces=["Mug","Bowl"]
  const links={home:"Tide Kiln",item:"Choose a piece",finish:"Review order"}
  return <main>
    <nav>{Object.entries(links).map(([id,label])=>
      <a key={id} href={"#"+id} data-testid={id} aria-current={page===id?"page":undefined}>{label}</a>
    )}</nav>
    <p>Your selection · <output data-testid="status" aria-live="polite">{value||"Empty"}</output></p>
    {page==="home" ? <>
      <h1>Tide Kiln</h1>
      <p>Two pieces from the last firing. Just one of each.</p>
      <h2>Mug</h2><p>300 ml · Sea green glaze pools under a thumb rest.</p>
      <h2>Bowl</h2><p>18 cm · A cobalt line circles a shallow sand glaze.</p>
      <details><summary>Care for both pieces</summary>Hand wash with a soft sponge and dry the unglazed foot.</details>
    </> : page==="item" ? <>
      <h1>Choose one piece</h1>
      <p>{ordered?"Your order is final.":"Selecting another piece replaces your choice."}</p>
      {pieces.map(piece=><button key={piece} data-testid={piece.toLowerCase()}
        aria-pressed={value.endsWith(piece)} disabled={ordered} onClick={()=>save(piece)}>{piece}</button>)}
    </> : <>
      <h1>{ordered?"Order confirmed":"Review your order"}</h1>
      <p>{ordered?"Thank you.":value?"You can place just one order.":"Choose a piece first."}</p>
      <button data-testid="order" disabled={!value||ordered} onClick={()=>save("Ordered "+value)}>Place order</button>
    </>}
  </main>
}
