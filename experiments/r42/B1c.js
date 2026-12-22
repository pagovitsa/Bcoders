export default function App({page,useStore}) {
  const [value,save]=useStore()
  const home=page==="home"
  return <main>
    <p>Lintel Studio · Syros, Greece</p>
    {page==="item"?<>
      <h1>Project notes</h1>
      <p>On Syros, three low rooms turn away from the north wind. Each opens onto the same courtyard, where an olive tree shades the dining table.</p>
      <label htmlFor="title">Project title</label>
      <input id="title" type="text" data-testid="edit" value={value}
        aria-describedby="hint" onChange={event=>save(event.target.value)} />
      <p id="hint">Saved as you type. Leave blank to use Courtyard House.</p>
      <button disabled={!value} onClick={()=>save("")}>Restore default</button>
      <a data-testid="preview" href="#finish">Preview project</a>
    </>:<>
      <h1 data-testid="headline" dir="auto" style={{overflowWrap:"anywhere",whiteSpace:"pre-wrap"}}>{value||"Courtyard House"}</h1>
      <figure>
        <svg width="100%" viewBox="0 0 300 130" role="img" aria-label="Plan of three rooms around an olive tree">
          <path fill="currentColor" d="M25 15h250v32H25zM25 52h70v65H25zM205 52h70v65h-70z"/>
          <circle cx="150" cy="82" r="20" fill="#728364"/>
        </svg>
        <figcaption>{home?"Selected residences · 01":"Three rooms share a courtyard in the lee of the hill."}</figcaption>
      </figure>
      {home?<a data-testid="project" href="#item">Explore the house</a>:<a data-testid="back" href="#home">Back to studio</a>}
    </>}
  </main>
}
