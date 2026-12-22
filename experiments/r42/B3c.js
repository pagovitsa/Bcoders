export default function App({page,useStore}){
  const [value,save]=useStore()
  const fallback='Courtyard House'
  const home=page==='home'
  return <main>
    <p>Lintel Studio</p>
    {page==='item'?<>
      <h1>Syros, Greece</h1>
      <p>Two stone wings shelter a courtyard from the summer wind. At noon a narrow slot in the roof draws a line of light across the dining table.</p>
      <details>
        <summary>Material notes</summary>
        <p>Dry stone faces the hillside. In the courtyard, pale lime plaster reflects daylight deep into the rooms.</p>
      </details>
      <label htmlFor="title">Project headline</label>
      <input id="title" type="text" data-testid="edit" value={value} onChange={e=>save(e.target.value)} aria-describedby="hint" placeholder={fallback} style={{boxSizing:'border-box',maxWidth:'100%'}}/>
      <p id="hint">Saved as you type on this device. Leave blank for {fallback}.</p>
      <button disabled={!value} onClick={()=>save('')}>Restore default</button>
      <a data-testid="preview" href="#finish">Preview project</a>
    </>:<>
      <h1 data-testid="headline" style={{overflowWrap:'anywhere',whiteSpace:'pre-wrap'}}>{value||fallback}</h1>
      {home?<>
        <p>Selected residences · Syros, Greece</p>
        <a data-testid="project" href="#item">Explore the house</a>
      </>:<>
        <p>Syros · A sheltered court joins two wings of local stone.</p>
        <a data-testid="back" href="#home">Back to Lintel Studio</a>
        <a href="#item">Edit headline</a>
      </>}
    </>}
  </main>
}
