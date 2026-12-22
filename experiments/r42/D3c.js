export default function App({page,useStore}){
  const [value,save]=useStore()
  const title="Courtyard House"
  return <main>
    <p>Lintel Studio · Architecture</p>
    {page==="item"?<>
      <h1>Courtyard House on Syros</h1>
      <p>Two low wings follow the hillside. A sheltered courtyard between them draws morning light into the kitchen and keeps the north wind off the table.</p>
      <label htmlFor="title">Project headline</label>
      <input id="title" type="text" data-testid="edit" value={value}
        aria-describedby="hint" placeholder={title} onChange={event=>save(event.target.value)}/>
      <p id="hint">Changes save on this device. Clear the field to restore Courtyard House.</p>
      <a data-testid="preview" href="#finish">Preview project</a>
    </>:<>
      <h1 data-testid="headline" style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{value||title}</h1>
      {page==="home"?<>
        <p>Selected work · Syros, Greece</p>
        <a data-testid="project" href="#item">Explore the house</a>
      </>:<>
        <p>Syros, Greece · A shaded court frames the Aegean between two limewashed walls.</p>
        <nav><a data-testid="back" href="#home">Back to studio</a>
          <a href="#item">Edit headline</a></nav>
      </>}
    </>}
  </main>
}
