export default function App({page,useStore}){
  const [value,save]=useStore()
  const ordered=value.startsWith("Ordered ")
  const pieces=["Mug","Bowl"]
  const views={home:"Tide Kiln",item:"Choose a piece",finish:"Your order"}
  return <main>
    <nav aria-label="Shop">
      {Object.keys(views).map(id=><a key={id} href={"#"+id} data-testid={id}
        aria-current={page===id?"page":undefined}>{views[id]}</a>)}
    </nav>
    <h1>{views[page]}</h1>
    <p>Selection · <output data-testid="status" aria-live="polite">{value||"Empty"}</output></p>
    {page==="home"?<>
      <p>One firing, two originals. Take home one piece from the salt coast.</p>
      <h2>Mug</h2><p>A thumb rest and a tide line of blue glaze for slow coffee.</p>
      <h2>Bowl</h2><p>A shallow basin with a sandy rim for summer peaches.</p>
    </>:page==="item"?<>
      <p>{ordered?"Your order is final.":"Pick one. You can switch pieces until you order."}</p>
      {pieces.map(name=><button key={name} data-testid={name.toLowerCase()}
        aria-pressed={value.endsWith(name)} disabled={ordered}
        onClick={()=>save(name)}>{name}</button>)}
    </>:<>
      <p>{ordered?"Thank you. Your piece is reserved.":value?"Check your choice. Orders are final.":"Choose a piece first."}</p>
      <button data-testid="order" disabled={!value||ordered}
        onClick={()=>save("Ordered "+value)}>{ordered?"Ordered":value?"Order "+value:"Order"}</button>
    </>}
  </main>
}
