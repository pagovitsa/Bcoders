export default function App({page,useStore}) {
  const [value,save]=useStore()
  return <main>
    <header>
      <strong>Lintel Studio</strong>
      <p>Architecture · Cyclades</p>
    </header>
    {page==='item' ? <>
      <h1>A house around an olive tree</h1>
      <p>On Syros, two limestone wings shelter a courtyard from the north wind. A shaded passage links the kitchen to a long table beneath the tree.</p>
      <h2>Project title</h2>
      <label htmlFor="title">Headline for the cover and project page</label>
      <input id="title" type="text" data-testid="edit" value={value}
        aria-describedby="hint" onChange={event=>save(event.target.value)} />
      <p id="hint">Edits save as you type. Clear the field to restore Courtyard House.</p>
      <a data-testid="preview" href="#finish">Preview project →</a>
    </> : <>
      <p>01 / Residential · Syros, Greece</p>
      <h1 data-testid="headline" style={{whiteSpace:'pre-wrap'}}>{value||'Courtyard House'}</h1>
      {page==='home' ? <>
        <p>Selected work from our island practice.</p>
        <a data-testid="project" href="#item">Explore the house →</a>
      </> : <>
        <p>Late light on the west wall. The courtyard doubles as an outdoor dining room.</p>
        <a data-testid="back" href="#home">← Back to Lintel Studio</a>
      </>}
    </>}
  </main>
}
