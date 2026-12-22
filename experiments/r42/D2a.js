export default function App({page,useStore}) {
  const [value,save]=useStore()
  const done=value.startsWith('Ordered ')
  return <main>
    <header>
      <strong>Tide Kiln</strong>
      <nav>{[['home','Studio'],['item','Choose'],['finish','Review']].map(([id,label])=>
        <a key={id} href={'#'+id} data-testid={id} aria-current={page===id?'page':undefined}>{label}</a>
      )}</nav>
      <p>Your order · <output data-testid="status" aria-live="polite">{value||'Empty'}</output></p>
    </header>
    {page==='home'?<>
      <h1>Two pieces from one firing</h1>
      <p>Mug · A thumb rest in speckled clay, glazed sea green.</p>
      <p>Bowl · A wide rim dipped in chalk white, with a bare stoneware foot.</p>
      <p>One of each. Choose one piece per order.</p>
    </>:page==='item'?<>
      <h1>Choose one piece</h1>
      {['Mug','Bowl'].map(piece=>
        <button key={piece} data-testid={piece.toLowerCase()} disabled={done}
          aria-pressed={value.endsWith(piece)} onClick={()=>save(piece)}>{piece}</button>
      )}
      <p>{done?'Order complete. Your choice is final.':value?'Select the other piece to switch, or open Review to order.':'Pick a piece to start.'}</p>
    </>:<>
      <h1>{done?'Order confirmed':'Review your choice'}</h1>
      <p>{done?'Thank you for supporting Tide Kiln.':value?'Ordering is final. You can still change your piece under Choose.':'Open Choose to select a piece first.'}</p>
      <button data-testid="order" disabled={!value||done} onClick={()=>save('Ordered '+value)}>Place order</button>
    </>}
  </main>
}
