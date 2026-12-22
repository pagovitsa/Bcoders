export default function App({page,useStore}){
  const [value,save]=useStore()
  const done=value?.startsWith("Ordered ")
  const item=page==="item"
  return <main>
    <nav aria-label="Shop">
      {["home","item","finish"].map((p,i)=><a key={p} data-testid={p} href={"#"+p} aria-current={page===p?"page":undefined}>{["Tide Kiln","Choose a piece","Review order"][i]}</a>)}
    </nav>
    <h1>{page==="home"?"Tide Kiln":item?"Two pieces, one kiln":done?"Order confirmed":"Review your choice"}</h1>
    <p>Basket · <output id="basket" data-testid="status" aria-live="polite" tabIndex={-1}>{value||"Empty"}</output></p>
    {page==="home"?<>
      <p>Hand-thrown. One of each.</p>
      <h2>Mug</h2><p>A thumb rest and a tide line of blue glaze.</p>
      <h2>Bowl</h2><p>Low, wide and speckled with iron.</p>
    </>:item?<>
      <p>{done?"Your order is final.":"Pick one. Switch before ordering."}</p>
      {["Mug","Bowl"].map(piece=><button key={piece} data-testid={piece.toLowerCase()} disabled={done} aria-pressed={value===piece||value==="Ordered "+piece} onClick={()=>save(piece)}>{piece}</button>)}
    </>:<>
      <p>{done?"Thank you.":value?"Ordering is final.":"Choose a piece first."}</p>
      <button data-testid="order" disabled={!value||done} onClick={()=>{
        save("Ordered "+value)
        document.getElementById("basket").focus()
      }}>{done?"Order placed":"Place order"}</button>
    </>}
  </main>
}
