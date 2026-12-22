export default function App({page,useStore}){
  const [value,save]=useStore()
  const ordered=value.startsWith('Ordered ')
  return <main>
    <strong>Tide Kiln</strong>
    <nav>{Object.entries({home:'Collection',item:'Choose',finish:'Review'}).map(([id,label])=>
      <a key={id} href={'#'+id} data-testid={id} aria-current={page===id?'page':undefined}>{label}</a>
    )}</nav>
    <p>Order · <output id="order-status" tabIndex={-1} data-testid="status" aria-live="polite">{value||'Empty'}</output></p>
    {page==='home'?<>
      <h1>Two pieces, one firing</h1>
      <h2>Mug</h2><p>Speckled clay, sea mist glaze. 300 ml.</p>
      <h2>Bowl</h2><p>Cobalt with a bare stoneware rim. 18 cm.</p>
      <a href="#item">Explore the pair</a>
    </>:page==='item'?<>
      <h1>Choose one ceramic</h1>
      <p>{ordered?'Your order is final.':'Choose again to switch pieces.'}</p>
      {['Mug','Bowl'].map(piece=>
        <button key={piece} data-testid={piece.toLowerCase()} disabled={ordered} aria-pressed={value.endsWith(piece)} onClick={()=>save(piece)}>{piece}</button>
      )}
      <p><a href="#finish">See your selection</a></p>
    </>:<>
      <h1>{ordered?'Thank you':'Final review'}</h1>
      <p>{ordered?'Your piece is reserved.':value?'One order only. All orders are final.':<a href="#item">Select a piece first</a>}</p>
      <button data-testid="order" disabled={!value||ordered} onClick={()=>{
        save('Ordered '+value)
        document.getElementById('order-status').focus()
      }}>Place order</button>
    </>}
  </main>
}
