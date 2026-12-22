export default function App({page,useStore}){
 const [value,save]=useStore()
 const done=value.startsWith('Ordered ')
 return <main>
 <header><strong>Tide Kiln</strong>
 <nav>{['home','item','finish'].map((id,i)=><a key={id} href={'#'+id} data-testid={id} aria-current={page===id?'page':undefined}>{['Collection','Choose','Order'][i]}</a>)}</nav>
 <output tabIndex={-1} data-testid="status" aria-live="polite">{value||'Empty'}</output></header>
 {page==='item'?<section>
 <h1>Choose a piece</h1>
 <p>{done?'Your order is final.':'Choose again to switch pieces before ordering.'}</p>
 {['Mug','Bowl'].map((name,i)=><article key={name}>
 <h2>{name}</h2><p>{i?'Shallow, with a bare clay rim.':'A thumb rest in sea green glaze.'}</p>
 <button data-testid={name.toLowerCase()} disabled={done} aria-pressed={value===name} onClick={()=>save(name)}>{value===name?'Selected':'Choose'} {name}</button>
 </article>)}
 </section>:page==='finish'?<section>
 <h1>{done?'Thank you':'Review your order'}</h1>
 <p>{done?'Your piece is reserved.':value?'One '+value+' · Orders are final.':'Choose a piece first.'}</p>
 <button data-testid="order" disabled={!value||done} onClick={e=>{
   save('Ordered '+value)
   e.currentTarget.closest('main').querySelector('output').focus()
 }}>Place order</button>
 </section>:<section>
 <h1>One firing, two pieces</h1>
 <p>A sea green Mug for slow mornings. A sand speckled Bowl for the first figs of summer.</p>
 <p>Wheel thrown in stoneware. One of each, one per order.</p>
 <a href="#item">See the pieces →</a>
 </section>}
 </main>
}
