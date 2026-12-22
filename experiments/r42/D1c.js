export default function App({page,useStore}){
  const [value,save]=useStore()
  const title=<h1 data-testid="headline" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{value||'Courtyard House'}</h1>
  return <main>
    <p>Lintel Studio</p>
    {page==='home'?<>
      <p>Selected works · 01 / Syros</p>
      {title}
      <p>A summer home organised around the shade of a single olive tree.</p>
      <a data-testid="project" href="#item">Explore the house →</a>
    </>:page==='item'?<>
      <h1>A room open to the sky</h1>
      <p>On Syros, two limestone wings shelter a courtyard from the north wind. A covered passage links the bedrooms to the kitchen, framing the sea at its far end.</p>
      <label htmlFor="title">Project title</label>
      <input id="title" type="text" data-testid="edit" value={value} aria-describedby="hint" placeholder="Courtyard House" onChange={e=>save(e.target.value)}/>
      <p id="hint">Edits save on this device as you type. Clear the field to restore Courtyard House.</p>
      <a data-testid="preview" href="#finish">Preview the project →</a>
    </>:<>
      {title}
      <p>Syros, Greece · The olive tree casts a moving canopy across the pale stone court.</p>
      <a data-testid="back" href="#home">← Back to selected works</a>
    </>}
  </main>
}
