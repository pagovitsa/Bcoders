export default function App({page,useStore}) {
  const [value,save]=useStore()
  const title="Courtyard House"
  const headline=<h1 data-testid="headline" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{value||title}</h1>
  return <main>
    <header>Lintel Studio</header>
    {page==="home" ? <>
      <p>Selected work · 01 / Syros, Greece</p>
      {headline}
      <p>A home arranged around a single olive tree.</p>
      <a data-testid="project" href="#item">Explore the house →</a>
    </> : page==="item" ? <>
      <h1>Inside the courtyard</h1>
      <p>On Syros, two limestone walls shelter a narrow courtyard from the summer wind. Sliding oak screens open the kitchen and sleeping rooms onto the same shaded terrace.</p>
      <details>
        <summary>Material notes</summary>
        <p>Rough stone holds the street edge. Inside, lime plaster draws reflected light into the deep window reveals.</p>
      </details>
      <h2>Project title</h2>
      <label htmlFor="title">Headline</label>
      <input id="title" type="text" data-testid="edit" value={value}
        placeholder={title} aria-describedby="hint" onChange={event=>save(event.target.value)}/>
      <p id="hint">Edits save on this device. Leave blank to use {title}.</p>
      <button disabled={!value} onClick={()=>save("")}>Restore default title</button>
      <a data-testid="preview" href="#finish">Preview project →</a>
    </> : <>
      {headline}
      <p>Syros, Greece · Morning light crosses the limestone court to reach the kitchen.</p>
      <a data-testid="back" href="#home">← Back to studio</a>
    </>}
  </main>
}
