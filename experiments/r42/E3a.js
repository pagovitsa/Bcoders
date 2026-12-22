export default function App({page,useStore}) {
  const [value,save]=useStore()
  const ordered=value.startsWith("Ordered ")
  const pieces=[
    ["Mug","Sea salt glaze · 280 ml","€32"],
    ["Bowl","Iron slip · 18 cm","€46"]
  ]
  return <main>
    <nav>{[["home","Tide Kiln"],["item","Choose"],["finish","Order"]].map(([id,label])=>
      <a key={id} href={"#"+id} data-testid={id} aria-current={page===id?"page":undefined}>{label}</a>
    )}</nav>
    <p>Basket · <output tabIndex={-1} data-testid="status" aria-live="polite">{value||"Empty"}</output></p>
    {page==="finish"?<>
      <h1>{ordered?"Order confirmed":"Review your order"}</h1>
      {value?<p>{pieces.find(([name])=>value.endsWith(name))?.join(" · ")}</p>:<p>Choose a piece first.</p>}
      <button data-testid="order" disabled={!value||ordered} onClick={e=>{
        save("Ordered "+value)
        e.currentTarget.closest("main").querySelector("output").focus()
      }}>
        {ordered?"Ordered":"Place order"}
      </button>
    </>:<>
      <h1>{page==="home"?"Tide Kiln":"Choose one piece"}</h1>
      <p>{ordered?"Your order is final.":page==="home"?"Two pieces from the last firing. Just one of each.":"Change your pick any time before ordering."}</p>
      {pieces.map(([name,detail,price])=><section key={name}>
        <h2>{name} · {price}</h2>
        <p>{detail}</p>
        {page==="item"&&<button data-testid={name.toLowerCase()} disabled={ordered} aria-pressed={value.endsWith(name)} onClick={()=>save(name)}>{name}</button>}
      </section>)}
    </>}
  </main>
}
