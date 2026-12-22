export default function App({page,useStore}) {
  const [value,save]=useStore()
  const home=page==="home"
  const title=value||"Courtyard House"
  return <main>
    <p><strong>Lintel Studio</strong> · Syros, Greece</p>
    {page==="item"?<>
      <h1>Inside the courtyard</h1>
      <p>On Syros, a stone wall turns the house away from the north wind. Each room opens south to a courtyard shaded by a single olive tree.</p>
      <label htmlFor="title">Project title</label>
      <input id="title" type="text" data-testid="edit" value={value}
        aria-describedby="hint" onChange={event=>save(event.target.value)}/>
      <p id="hint">Saved as you type. Clear the field to restore Courtyard House.</p>
      <a data-testid="preview" href="#finish">Preview project</a>
    </>:<>
      <h1 data-testid="headline" dir="auto" style={{overflowWrap:"anywhere",whiteSpace:"pre-wrap"}}>{title}</h1>
      <figure>
        <svg viewBox="0 0 300 128" role="img" aria-label="Plan of three wings around an olive tree">
          <path fill="currentColor" d="M12 8h276v112h-54V48H66v72H12Z"/>
          <path stroke="currentColor" strokeDasharray="3 4" d="M66 119h168"/>
          <circle cx="150" cy="82" r="20" fill="none" stroke="currentColor"/>
          <circle cx="150" cy="82" r="3" fill="currentColor"/>
        </svg>
        <figcaption>{home?"01 / Private residence":"Three wings frame a sheltered court facing south."}</figcaption>
      </figure>
      {home?<a data-testid="project" href="#item">Explore the house</a>:<a data-testid="back" href="#home">Back to studio</a>}
    </>}
  </main>
}
