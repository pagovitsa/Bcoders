export default function App({page,useStore}) {
  const [value,save]=useStore()
  const title="Courtyard House"
  return <main>
    <header>Lintel Studio</header>
    {page==="item"?<>
      <h1>Project notes</h1>
      <p>On Syros, three low rooms wrap a stone courtyard. A deep lintel shades the kitchen door and frames the sea beyond the fig tree.</p>
      <label>Project title
        <input data-testid="edit" value={value} onChange={e=>save(e.target.value)} placeholder={title} aria-describedby="hint"/>
      </label>
      <p id="hint">Saved on this device as you type. Leave blank for {title}.</p>
      <button disabled={!value} onClick={e=>{
        save("")
        e.currentTarget.closest("main").querySelector("input").focus()
      }}>Restore original title</button>
      <nav><a data-testid="preview" href="#finish">Preview project →</a></nav>
    </>:<>
      <p>01 / Residential · Syros, Greece</p>
      <h1 data-testid="headline">{value||title}</h1>
      <figure>
        <svg viewBox="0 0 320 144" width="100%" role="img" aria-label="Plan of three rooms around a courtyard with a fig tree" fill="none" stroke="currentColor">
          <path strokeWidth="3" d="M92 120H20V16H300V120H228V62H92ZM92 62V16M228 62V16"/>
          <circle cx="158" cy="94" r="21"/>
          <path d="M153 94h10m-5-5v10M92 120H228" strokeDasharray="3 2"/>
        </svg>
        <figcaption>A fig tree marks the centre of an open-air room.</figcaption>
      </figure>
      {page==="home"?<a data-testid="project" href="#item">Explore the house →</a>
        :<a data-testid="back" href="#home">← Back to Lintel Studio</a>}
    </>}
  </main>
}
