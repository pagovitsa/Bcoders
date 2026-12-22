export default function App({page,useStore}) {
  const [value,save]=useStore()
  const ordered=value.startsWith("Ordered ")
  const titles={home:"Tide Kiln",item:"Choose a piece",finish:"Your order"}
  return <main>
    <nav aria-label="Shop">
      {Object.keys(titles).map(id=><a key={id} href={"#"+id} data-testid={id}
        aria-current={page===id?"page":undefined}>{titles[id]}</a>)}
    </nav>
    <h1>{titles[page]}</h1>
    <p>Basket · <output data-testid="status" aria-live="polite">{value||"Empty"}</output></p>
    {page==="home"?<>
      <p>Two pieces from the last firing. Just one of each.</p>
      <dl>
        <dt>Mug</dt><dd>A thumb rest in the handle and a tide line of blue glaze. 280 ml.</dd>
        <dt>Bowl</dt><dd>Wide and shallow with a rim of bare red clay. 18 cm.</dd>
      </dl>
    </>:page==="item"?<>
      <p>{ordered?"Your order is final.":"Choose one. You can switch until you order."}</p>
      {["Mug","Bowl"].map(piece=><button key={piece} data-testid={piece.toLowerCase()}
        aria-pressed={value.endsWith(piece)} disabled={ordered} onClick={()=>save(piece)}>{piece}</button>)}
      {value&&!ordered&&<button onClick={()=>save("")}>Clear choice</button>}
    </>:<>
      <p>{ordered?"Thank you. Your piece is set aside.":value?"You can’t change your choice after you place the order.":"Choose a piece first."}</p>
      <button data-testid="order" disabled={!value||ordered}
        onClick={()=>save("Ordered "+value)}>Place order</button>
    </>}
  </main>
}
