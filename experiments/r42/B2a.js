export default function App({page,useStore}) {
  const [value,save]=useStore()
  const ordered=value.startsWith("Ordered ")
  const links={home:"Studio",item:"Pieces",finish:"Order"}
  return <main>
    <nav>{Object.entries(links).map(([id,label])=>
      <a key={id} href={"#"+id} data-testid={id} aria-current={page===id?"page":undefined}>{label}</a>
    )}</nav>
    <p>Tide Kiln · <output data-testid="status" aria-live="polite">{value||"Empty"}</output></p>
    {page==="home"?<>
      <h1>Two pieces, one firing</h1>
      <p>One of each, thrown by hand. The mug catches a deep blue pool of glaze at its foot. On the bowl, the same blue breaks over a carved rim.</p>
      <a href="#item">Compare the pieces</a>
    </>:page==="item"?<>
      <h1>Choose one piece</h1>
      {["Mug","Bowl"].map((piece,i)=>
        <p key={piece}>
          <button data-testid={piece.toLowerCase()} disabled={ordered}
            aria-pressed={value.endsWith(piece)} onClick={()=>save(piece)}>{piece}</button>
          {i?" 18 cm · low and wide":" 300 ml · thumb rest"}
        </p>
      )}
      {ordered?"Order complete.":value?<a href="#finish">Review your {value}</a>:"You can switch pieces before ordering."}
    </>:<>
      <h1>{ordered?"Thank you":"Review order"}</h1>
      <p>{ordered?"Your piece is reserved.":value?"One "+value+". Once you place the order, it’s final.":<a href="#item">Choose a piece first</a>}</p>
      <button data-testid="order" disabled={!value||ordered} onClick={()=>save("Ordered "+value)}>Place order</button>
    </>}
  </main>
}
