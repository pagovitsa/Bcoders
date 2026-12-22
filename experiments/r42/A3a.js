export default function App({page,useStore}){
  const [value,save]=useStore()
  const done=value.startsWith('Ordered ')
  const home=page==='home', item=page==='item'
  return <main>
    <header>
      <strong>Tide Kiln</strong>
      <nav>{['home','item','finish'].map((id,i)=>
        <a key={id} href={'#'+id} data-testid={id} aria-current={page===id?'page':undefined}>
          {['Collection','Choose','Order'][i]}
        </a>)}</nav>
      <p>Your piece · <output data-testid="status" aria-live="polite">{value||'Empty'}</output></p>
    </header>
    <h1>{home?'The salt glaze pair':item?'Choose one piece':done?'Order received':'Review your choice'}</h1>
    {home?<section>
      <h2>Mug</h2><p>A thumb rest and a tide line of blue slip.</p>
      <h2>Bowl</h2><p>Shallow stoneware with a sand coloured rim.</p>
      <p>One of each, thrown by hand. Choose a single piece.</p>
    </section>:item?<section>
      {['Mug','Bowl'].map(piece=>
        <button key={piece} data-testid={piece.toLowerCase()} disabled={done}
          aria-pressed={value.endsWith(piece)} onClick={()=>save(piece)}>{piece}</button>)}
      <p>{done?'Your order is final.':value?'Change your pick here or continue to Order.':'Select a piece to continue.'}</p>
    </section>:<section>
      <p>{done?'Thank you for supporting the kiln.':value?'Only one order is possible. Check your choice before ordering.':'Visit Choose to select a piece first.'}</p>
      <button data-testid="order" disabled={!value||done} onClick={()=>save('Ordered '+value)}>Place order</button>
    </section>}
  </main>
}
