export default function App({page,useStore}){
  const [value,save]=useStore()
  const ordered=value.startsWith('Ordered ')
  const piece=value.replace('Ordered ','')
  const titles={home:'Tide Kiln',item:'Choose a piece',finish:ordered?'Order received':'Review your choice'}
  return <main>
    <nav>{Object.keys(titles).map(id=><a key={id} href={'#'+id} data-testid={id} aria-current={page===id?'page':undefined}>{titles[id]}</a>)}</nav>
    <h1>{titles[page]}</h1>
    <p>Basket · <output data-testid="status" aria-live="polite">{value||'Empty'}</output></p>
    {page==='home'&&<>
      <p>Two pieces from the last firing. Just one of each.</p>
      <h2>Mug</h2><p>A thumb rest and a tide line of blue glaze.</p>
      <h2>Bowl</h2><p>A wide rim of bare clay around a pool of sea green.</p>
    </>}
    {page==='item'&&<>
      <p>{ordered?'Your order is final.':'Choose one. You can switch pieces until you order.'}</p>
      {['Mug','Bowl'].map(p=><button key={p} data-testid={p.toLowerCase()} disabled={ordered} aria-pressed={piece===p} onClick={()=>save(p)}>{p}</button>)}
    </>}
    {page==='finish'&&<>
      <p>{ordered?'Thank you. Your piece is reserved.':piece?'One '+piece.toLowerCase()+'. Placing your order is final.':'Choose a piece first.'}</p>
      <button data-testid="order" disabled={!piece||ordered} onClick={()=>save('Ordered '+piece)}>Place order</button>
    </>}
  </main>
}
