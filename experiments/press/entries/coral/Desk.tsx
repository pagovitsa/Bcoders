import { memo, type CSSProperties } from "react"
import { palettes, performers, type DeskProps } from "./design"
import { Icon, Wave } from "./Icons"

const Thumbnail = memo(function Thumbnail({ art, palette }: { art: number; palette: number }) {
  const { Art } = performers[art]
  const p = palettes[palette]
  return (
    <svg className="thumbnail" aria-hidden="true" viewBox="0 0 720 610">
      <rect width="720" height="610" fill={p.paper} />
      <Art p={p} intensity={5} />
    </svg>
  )
})

const fields = [
  { key: "title", label: "Τίτλος", error: "Γράψε έναν τίτλο." },
  { key: "venue", label: "Χώρος", error: "Γράψε τον χώρο." },
] as const

const check = <span className="selected" aria-hidden="true"><Icon name="check" /></span>

function Inspector({ draft, patch }: Pick<DeskProps, "draft" | "patch">) {
  const progress = { "--progress": `${(draft.intensity - 1) * 12.5}%` } as CSSProperties
  return (
    <aside className="editor" aria-label="Επεξεργασία αφίσας">
      <section className="edit-section" aria-labelledby="details-heading">
        <h2 className="heading" id="details-heading"><Icon name="type" />Στοιχεία αφίσας</h2>
        <div className="fields">
          {fields.map(({ key, label, error }) => {
            const invalid = !draft[key].trim()
            return (
              <div className="field" key={key}>
                <label htmlFor={key}>{label}</label>
                <input
                  type="text"
                  id={key}
                  data-testid={key}
                  value={draft[key]}
                  required
                  maxLength={36}
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={invalid}
                  aria-describedby={invalid ? `${key}-error` : undefined}
                  onChange={event => patch({ [key]: event.currentTarget.value })}
                />
                {invalid ? <span className="error" id={`${key}-error`} role="alert">{error}</span> : null}
              </div>
            )
          })}
        </div>
      </section>

      <section className="edit-section" aria-labelledby="art-heading">
        <h2 className="heading" id="art-heading"><Icon name="drawing" />Εικονογράφηση</h2>
        <div className="choices art-choices">
          {performers.map(({ name }, i) => (
            <button
              type="button"
              className="choice art-choice"
              key={name}
              data-testid={`art-${i}`}
              aria-pressed={draft.art === i}
              onClick={() => patch({ art: i })}
            >
              <Thumbnail art={i} palette={draft.palette} />
              <span className="art-name">{name}</span>
              {draft.art === i ? check : null}
            </button>
          ))}
        </div>
      </section>

      <section className="edit-section" aria-labelledby="palette-heading">
        <div className="section-head">
          <h2 className="heading" id="palette-heading"><Icon name="palette" />Παλέτα</h2>
          <span className="palette-name">{palettes[draft.palette].name}</span>
        </div>
        <div className="choices palette-choices">
          {palettes.map((p, i) => (
            <button
              type="button"
              className="choice palette-choice"
              key={p.name}
              data-testid={`palette-${i}`}
              aria-label={p.name}
              title={p.name}
              aria-pressed={draft.palette === i}
              onClick={() => patch({ palette: i })}
            >
              <svg className="swatch" aria-hidden="true" viewBox="0 0 100 32" preserveAspectRatio="none">
                <rect width="100" height="32" fill={p.paper} />
                <rect x="28" width="72" height="32" fill={p.ink} />
                <rect x="56" width="44" height="32" fill={p.pop} />
                <rect x="81" width="19" height="32" fill={p.accent} />
              </svg>
              {draft.palette === i ? check : null}
            </button>
          ))}
        </div>
      </section>

      <section className="edit-section rhythm" aria-labelledby="rhythm-heading">
        <div className="section-head">
          <h2 className="heading" id="rhythm-heading">
            <Icon name="rhythm" /><label htmlFor="intensity">Ένταση ρυθμού</label>
          </h2>
          <span className="level" aria-hidden="true">{draft.intensity}<span> / 9</span></span>
        </div>
        <input
          className="slider"
          style={progress}
          id="intensity"
          data-testid="intensity"
          type="range"
          min={1}
          max={9}
          step={1}
          value={draft.intensity}
          onChange={event => patch({ intensity: event.currentTarget.valueAsNumber })}
        />
      </section>

      <button
        className="invitations"
        type="button"
        data-testid="bonus"
        aria-pressed={draft.bonus}
        aria-labelledby="invitation-label"
        aria-describedby="invitation-hint"
        onClick={() => patch({ bonus: !draft.bonus })}
      >
        <Icon name="tickets" />
        <span className="invitation-copy">
          <strong id="invitation-label">Δύο προσκλήσεις</strong>
          <span id="invitation-hint">Μπαίνουν στο κάτω μέρος της αφίσας για να τις κόψεις και να τις μοιράσεις.</span>
        </span>
        <span className="switch" aria-hidden="true" />
      </button>
    </aside>
  )
}

export function Desk(props: DeskProps) {
  const { draft, patch, poster, status } = props
  const actions = [
    { name: "undo", label: "Αναίρεση", enabled: props.canUndo },
    { name: "redo", label: "Επανάληψη", enabled: props.canRedo },
    { name: "reset", label: "Επαναφορά αρχικών ρυθμίσεων", enabled: props.canReset },
  ] as const
  return (
    <div className="studio" lang="el">
      <header className="toolbar">
        <div className="brand">
          <Wave />
          <h1>Κύμα</h1>
          <span className="descriptor">Εργαστήριο αφίσας</span>
        </div>
        <div className="history" role="group" aria-label="Ιστορικό αλλαγών">
          {actions.map(({ name, label, enabled }) => (
            <button
              key={name}
              type="button"
              data-testid={name}
              aria-label={label}
              title={label}
              disabled={!enabled}
              onClick={props[name]}
            >
              <Icon name={name} />
            </button>
          ))}
        </div>
        <button
          type="button"
          className="download"
          data-testid="export"
          onClick={props.download}
          disabled={fields.some(({ key }) => !draft[key].trim())}
        >
          <Icon name="download" />
          Λήψη SVG
        </button>
      </header>
      <main className="workspace">
        <figure className="proof" aria-label="Προεπισκόπηση αφίσας">
          <div className="sheet">
            <span className="marks" aria-hidden="true" />
            {poster}
          </div>
          <figcaption className="caption">
            <span className="status" role="status">{status}</span>
            <span className="dimensions">720 × 960 px</span>
          </figcaption>
        </figure>
        <Inspector draft={draft} patch={patch} />
      </main>
    </div>
  )
}
