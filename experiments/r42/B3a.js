export default function App({page,useStore}){
  const [value,save]=useStore()
  const done=value.startsWith('Ordered ')
  const titles={home:'Tide Kiln',item:'Choose a piece',finish:'Review order'}
  return <main>
    <nav aria-label="Shop">
      {Object.keys(titles).map(k=><a key={k} href={'#'+k} data-testid={k} aria-current={page===k?'page':undefined}>{titles[k]}</a>)}
    </nav>
    <h1>{done&&page==='finish'?'Order confirmed':titles[page]}</h1>
    <p>Your selection</p>
    <output role="status" aria-live="polite" data-testid="status">{value||'Empty'}</output>
    {page==='home'?<>
      <p>Two pieces from the last firing. Just one of each.</p>
      <h2>Mug</h2><p>A thumb rest in speckled clay, dipped in sea blue.</p>
      <h2>Bowl</h2><p>A low, wide rim with a pool of celadon at its centre.</p>
      <a href={value?'#finish':'#item'}>{done?'View receipt':value?'Review selection':'Pick a piece'}</a>
    </>:page==='item'?<>
      <p>{done?'This order is final.':'Choose one. You can switch until you order.'}</p>
      {['Mug','Bowl'].map(p=><button key={p} data-testid={p.toLowerCase()} disabled={done} aria-pressed={value.endsWith(p)} onClick={()=>save(p)}>{p}</button>)}
    </>:<>
      {value?<p>{done?'Thank you. Your piece is reserved.':'You can order once. Check your selection first.'}</p>:<a href="#item">Choose your piece first</a>}
      <button data-testid="order" disabled={!value||done} onClick={()=>save('Ordered '+value)}>Order</button>
    </>}
  </main>
}
