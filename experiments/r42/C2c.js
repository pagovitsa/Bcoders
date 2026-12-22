export default function App({page,useStore}){
  const [value,save]=useStore()
  const headline=<h1 data-testid="headline" style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{value||"Courtyard House"}</h1>
  return <main>
    <header>Lintel Studio · Architecture</header>
    {page==="home"?<>
      <p>Selected work · 01 / Syros, Greece</p>
      {headline}
      <p>A house drawn around a patch of sky.</p>
      <a data-testid="project" href="#item">Explore the house and edit its title</a>
    </>:page==="item"?<>
      <h1>Inside the courtyard</h1>
      <p>On Syros, two stone wings turn their backs to the north wind. Between them a courtyard becomes an open-air room, shaded by a single olive tree.</p>
      <label htmlFor="title">Project headline</label>
      <input id="title" type="text" data-testid="edit" value={value} onChange={e=>save(e.target.value)} aria-describedby="hint"/>
      <p id="hint">Edits save automatically in this browser. Clear the field to restore Courtyard House.</p>
      <a data-testid="preview" href="#finish">Preview project</a>
    </>:<>
      {headline}
      <p>Syros · A sheltered courtyard joins two stone wings.</p>
      <a href="#item">Edit headline</a>
      <a data-testid="back" href="#home">Back to the studio</a>
    </>}
  </main>
}
