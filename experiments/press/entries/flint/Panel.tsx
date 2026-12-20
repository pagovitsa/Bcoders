import type { PanelProps } from "./spec"
import { validField } from "./draft"
import { Poster } from "./Poster"
import { Icon } from "./Icon"
import { palettes, plates } from "./series"

const actions = [
  ["undo", "Αναίρεση"],
  ["redo", "Επανάληψη"],
  ["reset", "Επαναφορά αρχικών ρυθμίσεων"],
] as const
const fields = [
  ["title", "Τίτλος", "type", "Συμπλήρωσε τον τίτλο."],
  ["venue", "Χώρος", "pin", "Συμπλήρωσε τον χώρο."],
] as const

function Controls({ draft, edit }: Pick<PanelProps, "draft" | "edit">) {
  const fill = (draft.intensity - 1) * 12.5 + "%"
  return (
    <section className="controls" aria-label="Ρυθμίσεις αφίσας">
      <div className="details">
        <div className="line">
          <h2>Στοιχεία συναυλίας</h2>
          <time dateTime="2027-07-18"><Icon name="calendar" size={16}/>18.07.2027</time>
        </div>
        {fields.map(([id, label, icon, message]) => {
          const invalid = !validField(draft[id])
          return (
            <div className="field" key={id}>
              <div className="line">
                <label htmlFor={id}>{label}</label>
                {invalid && (
                  <span className="error" id={id + "-error"}>
                    {draft[id].trim() ? "Αφαίρεσε μη έγκυρους χαρακτήρες." : message}
                  </span>
                )}
              </div>
              <Icon name={icon} size={18}/>
              <input id={id} type="text" data-testid={id} maxLength={36} required
                aria-invalid={invalid} aria-describedby={invalid ? id + "-error" : undefined}
                value={draft[id]} onChange={event => edit({ [id]: event.currentTarget.value })}/>
            </div>
          )
        })}
      </div>

      <div className="choices" role="group" aria-labelledby="illustrations">
        <h3 id="illustrations">Εικονογράφηση</h3>
        {plates.map(({ name, Art }, i) => (
          <button type="button" key={name} data-testid={"art-" + i}
            aria-pressed={draft.art === i} onClick={() => edit({ art: i })}>
            <svg viewBox="0 0 720 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true"
              style={{ backgroundColor: palettes[draft.palette].colors.paper }}>
              <Art colors={palettes[draft.palette].colors} intensity={draft.intensity}/>
            </svg>
            {name}
            {draft.art === i && <span className="tick"><Icon name="check" size={14}/></span>}
          </button>
        ))}
      </div>
      <div className="choices" role="group" aria-labelledby="inks">
        <h3 id="inks">Παλέτα</h3>
        {palettes.map(({ name, colors }, i) => (
          <button type="button" key={name} data-testid={"palette-" + i}
            aria-pressed={draft.palette === i} onClick={() => edit({ palette: i })}>
            <span className="swatch" aria-hidden="true">
              {[colors.paper, colors.ink, colors.red, colors.gold].map(color => (
                <span key={color} style={{ backgroundColor: color }}/>
              ))}
            </span>
            {name}
            {draft.palette === i && <span className="tick"><Icon name="check" size={14}/></span>}
          </button>
        ))}
      </div>

      <div className="volume">
        <div className="line">
          <label htmlFor="intensity"><Icon name="sound" size={18}/>Ένταση</label>
          <output htmlFor="intensity">{draft.intensity}</output>
        </div>
        <input id="intensity" data-testid="intensity" type="range" min={1} max={9} step={1}
          value={draft.intensity} onChange={event => edit({ intensity: event.currentTarget.valueAsNumber })}
          style={{ backgroundImage: `linear-gradient(to right, var(--teal) ${fill}, #d6dcd7 ${fill})` }}/>
      </div>
      <div className="slips">
        <button type="button" data-testid="bonus" aria-pressed={draft.slips}
          aria-describedby="hint" onClick={() => edit({ slips: !draft.slips })}>
          <Icon name="scissors"/>Αποκόμματα
          <span className="switch" aria-hidden="true"/>
        </button>
        <p id="hint">Πρόσθεσε 8 αποκόμματα με τα στοιχεία της συναυλίας για να τα πάρει το κοινό.</p>
      </div>
    </section>
  )
}

export function Panel(props: PanelProps) {
  const { draft, svgRef, edit, download, status } = props
  return (
    <div className="kyma">
      <header className="bar">
        <h1><Icon name="wave" size={40}/>Κύμα<span>Εργαστήριο αφίσας</span></h1>
        {actions.map(([key, label]) => (
          <button type="button" key={key} data-testid={key} aria-label={label} title={label}
            disabled={!props[key]} onClick={props[key]}>
            <Icon name={key}/>
          </button>
        ))}
        <button type="button" className="download" data-testid="export" aria-label="Λήψη SVG"
          disabled={!download} onClick={download}>
          <Icon name="download" size={18}/><span>Λήψη<span> SVG</span></span>
        </button>
      </header>
      <main className="bench">
        <figure className="proof" aria-label="Προεπισκόπηση αφίσας">
          <div className="sheet"><Poster draft={draft} svgRef={svgRef}/></div>
          <figcaption>
            <span className="dimensions">720 × 960</span>
            <span role="status">{status}</span>
          </figcaption>
        </figure>
        <Controls draft={draft} edit={edit}/>
      </main>
    </div>
  )
}
