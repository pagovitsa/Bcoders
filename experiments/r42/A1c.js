export default function App({page,useStore}){
  const [value,save]=useStore()
  const title=value||'Courtyard House'
  return <main>
    <header>Lintel Studio</header>
    {page==='home'&&<>
      <p>Selected works / 01 · Syros, Greece</p>
      <h1 data-testid="headline">{title}</h1>
      <p>A house arranged around a single olive tree.</p>
      <a data-testid="project" href="#item">Explore the house →</a>
    </>}
    {page==='item'&&<>
      <h1>Syros / Project notes</h1>
      <p>On a hillside above the harbour, two limestone walls shelter the courtyard house from the north wind. A shaded passage links the kitchen and bedrooms across the court.</p>
      <label htmlFor="title">Project headline</label>
      <input id="title" type="text" data-testid="edit" value={value} onChange={e=>save(e.target.value)} placeholder="Courtyard House" aria-describedby="hint"/>
      <p id="hint">Edits save locally as you type. Clear the field to restore Courtyard House.</p>
      <a data-testid="preview" href="#finish">Preview project →</a>
    </>}
    {page==='finish'&&<>
      <p>Syros, Greece / Residential</p>
      <h1 data-testid="headline">{title}</h1>
      <p>Afternoon light traces the limestone threshold between kitchen and courtyard.</p>
      <a data-testid="back" href="#home">← Back to Lintel Studio</a>
    </>}
  </main>
}
