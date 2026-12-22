export default function App({page,useStore}) {
  const [value,save]=useStore()
  const title=value||'Courtyard House'
  return <main>
    <header><strong>Lintel Studio</strong> · Cyclades</header>
    {page==='item'?<>
      <h1>Inside the courtyard</h1>
      <p>On Syros, two limestone wings turn their backs to the north wind. A shaded passage connects the kitchen to a fig tree at the centre of the house.</p>
      <label htmlFor="title">Project title</label>
      <input id="title" type="text" data-testid="edit" value={value}
        aria-describedby="hint" onChange={event=>save(event.target.value)}/>
      <p id="hint">Changes save on this device as you type. Clear the field to restore Courtyard House.</p>
      <a data-testid="preview" href="#finish">Preview project</a>
    </>:<>
      <p>01 / Private residence · Syros, Greece</p>
      <h1 data-testid="headline" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{title}</h1>
      <svg viewBox="0 0 300 110" width="100%" role="img" aria-label="Plan of two wings around the fig tree" fill="none" stroke="currentColor">
        <path strokeWidth="3" d="M92 79V11H12V99H92V91M208 79V11H288V99H208V91M92 11H208"/>
        <path d="M12 47H92M208 67H288M92 29H208" />
        <circle cx="150" cy="63" r="20"/>
      </svg>
      {page==='finish'?<>
        <p>West terrace · The last light crosses the limewashed wall and traces the edge of the courtyard.</p>
        <a data-testid="back" href="#home">Back to portfolio</a>
      </>:<>
        <p>A house built around the afternoon shade of a single fig tree.</p>
        <a data-testid="project" href="#item">Explore the house</a>
      </>}
    </>}
  </main>
}
