export default function App({page,useStore}) {
  const [value,save]=useStore()
  const title=value||"Courtyard House"
  return <main>
    <p>Lintel Studio · Cyclades</p>
    {page==="item"?<>
      <h1 id="item" tabIndex={-1}>A house on Syros</h1>
      <p>Three limestone walls shelter the courtyard from the north wind. A sliding timber screen opens the kitchen to the shade of a single fig tree.</p>
      <label htmlFor="title">Project title</label>
      <input id="title" type="text" data-testid="edit" value={value} onChange={e=>save(e.target.value)} aria-describedby="hint" placeholder="Courtyard House"/>
      <p id="hint">Saved as you type on this device. Leave blank to use Courtyard House.</p>
      <a href="#finish" data-testid="preview">Preview project</a>
      <a href="#home">Return to portfolio</a>
    </>:<>
      <h1 id={page} tabIndex={-1} data-testid="headline" dir="auto" style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{title}</h1>
      {page==="home"?<>
        <p>Selected work · 01</p>
        <p>On a hillside above the port of Syros, a family home turns inward to find shade.</p>
        <a href="#item" data-testid="project">Explore the house</a>
      </>:<>
        <p>Syros, Greece · Late light falls across the limestone courtyard and into the kitchen.</p>
        <a href="#item">Edit project title</a>
        <a href="#home" data-testid="back">Back to portfolio</a>
      </>}
    </>}
  </main>
}
