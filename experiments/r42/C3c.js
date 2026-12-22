export default function App({page,useStore}){
  const [value,save]=useStore()
  const title=value||'Courtyard House'
  const headline=<h1 data-testid="headline" style={{overflowWrap:'anywhere',whiteSpace:'pre-wrap'}}>{title}</h1>
  return <main>
    <header><strong>Lintel Studio</strong> · Cyclades, Greece</header>
    {page==='home'?<>
      <p>Selected works / 01</p>
      {headline}
      <p>Syros · Private residence</p>
      <a data-testid="project" href="#item">Explore the courtyard</a>
    </>:page==='item'?<>
      <h1>Inside the courtyard</h1>
      <p>On a hillside in Syros, two limestone wings shelter the courtyard house from the north wind. A fig tree marks the passage from kitchen to sea terrace.</p>
      <label htmlFor="title">Project title</label>
      <input id="title" type="text" data-testid="edit" value={value} onChange={e=>save(e.target.value)} aria-describedby="hint"/>
      <p id="hint">Edits save on this device. Clear the title to restore Courtyard House.</p>
      <p style={{overflowWrap:'anywhere',whiteSpace:'pre-wrap'}}>Cover title · {title}</p>
      <a data-testid="preview" href="#finish">Preview project</a>
    </>:<>
      {headline}
      <p>Syros · A courtyard framed in local limestone, its shade drawn by a single fig tree.</p>
      <nav>
        <a href="#item">Edit title</a>
        <a data-testid="back" href="#home">Return to portfolio</a>
      </nav>
    </>}
  </main>
}
