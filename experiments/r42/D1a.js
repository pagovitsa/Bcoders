export default function App({page,useStore}){
  const [value,save]=useStore()
  const ordered=value.startsWith('Ordered ')
  return <main>
    <nav aria-label="Shop">
      <a data-testid="home" href="#home">Collection</a>
      <a data-testid="item" href="#item">Choose</a>
      <a data-testid="finish" href="#finish">Review order</a>
    </nav>
    <p>Tide Kiln · <output data-testid="status" aria-live="polite">{value||'Empty'}</output></p>
    {page==='home'?<>
      <h1>Two pieces at low tide</h1>
      <p>One of each, thrown by hand. Choose one piece to take home.</p>
      <h2>Mug</h2><p>A thumb rest in speckled clay, glazed sea green inside.</p>
      <h2>Bowl</h2><p>A wide rim of bare stoneware around a pool of cobalt.</p>
    </>:page==='item'?<>
      <h1>Choose a piece</h1>
      <p>{ordered?'Your order is final.':'Switch pieces freely before ordering.'}</p>
      {['Mug','Bowl'].map(piece=><button key={piece} data-testid={piece.toLowerCase()} disabled={ordered} aria-pressed={value.endsWith(piece)} onClick={()=>save(piece)}>{piece}</button>)}
    </>:<>
      <h1>{ordered?'Thank you':'Review your order'}</h1>
      <p>{ordered?'Your piece is reserved.':value?'You can order once. Check your choice before confirming.':'Choose a piece first.'}</p>
      <button data-testid="order" disabled={!value||ordered} onClick={()=>save('Ordered '+value)}>Order</button>
    </>}
  </main>
}
