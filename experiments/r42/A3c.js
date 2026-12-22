export default function App({page,useStore}){
  const [value,save]=useStore()
  const title=value||'Courtyard House'
  const home=page==='home'
  return <main>
    <header>
      <strong>Lintel Studio</strong>
      <p>Residential architecture · Syros, Greece</p>
    </header>
    {page==='item'?<section>
      <h1>Inside the courtyard</h1>
      <p>On Syros, two limestone wings turn towards a sheltered court. A low opening in the east wall brings the sea into view from the breakfast table.</p>
      <h2>Project title</h2>
      <label htmlFor="title">Headline for the cover and project page</label>
      <input id="title" type="text" data-testid="edit" value={value}
        placeholder="Courtyard House" aria-describedby="hint"
        onChange={event=>save(event.target.value)}/>
      <p id="hint">Changes save as you type. Clear the field to restore Courtyard House.</p>
      <a data-testid="preview" href="#finish">Preview project →</a>
    </section>:<article>
      <h1 data-testid="headline" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{title}</h1>
      {home?<>
        <p>Selected work · 01</p>
        <p>A house arranged around a pocket of still air.</p>
        <a data-testid="project" href="#item">Explore the house →</a>
      </>:<>
        <p>Syros · Morning light crosses the limestone court to reach the kitchen.</p>
        <a data-testid="back" href="#home">← Back to the studio</a>
      </>}
    </article>}
  </main>
}
