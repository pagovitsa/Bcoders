export default function App({page,useStore}) {
  const [value,save]=useStore()
  const ordered=value.startsWith('Ordered ')
  const pieces=[
    ['Mug','A thumb rest in the handle, a wash of iron at the rim.'],
    ['Bowl','A wide foot and a pool of sea-green glaze.']
  ]
  return <main>
    <header>
      <strong>Tide Kiln</strong>
      <nav>
        <a data-testid="home" href="#home">Collection</a>
        <a data-testid="item" href="#item">Choose</a>
        <a data-testid="finish" href="#finish">Order</a>
      </nav>
      <output tabIndex={-1} data-testid="status" aria-live="polite">{value||'Empty'}</output>
    </header>
    {page==='finish' ? <>
      <h1>{ordered?'Order received':'Review your piece'}</h1>
      <p>{ordered?'Thank you. Your piece is set aside.':value||'Choose a piece first.'}</p>
      <button data-testid="order" disabled={!value||ordered}
        onClick={e=>{
          save('Ordered '+value)
          e.currentTarget.closest('main').querySelector('output').focus()
        }}>Place order</button>
    </> : <>
      <h1>{page==='home'?'Two pieces, one firing':'Choose one piece'}</h1>
      <p>Each made once. {ordered?'Your order is final.':'You can switch until you order.'}</p>
      {pieces.map(([name,detail])=><article key={name}>
        <h2>{name}</h2><p>{detail}</p>
        {page==='item'&&<button data-testid={name.toLowerCase()} disabled={ordered}
          aria-pressed={value.endsWith(name)} onClick={()=>save(name)}>{name}</button>}
      </article>)}
    </>}
  </main>
}
