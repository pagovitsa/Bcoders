"use client";

import { useRef, type CSSProperties } from "react";
import { useEditor, validText } from "./editor";
import { Poster } from "./Poster";
import { Scene, inks } from "./Scenes";
import type { Editor } from "./types";

const artwork = ["Ψάρια", "Δύση", "Πτήση"];
const palettes = [
  { name: "Αιγαίο", colors: "μπλε, ιβουάρ και κόκκινο" },
  { name: "Κοράλλι", colors: "κρεμ, μαύρο και κοραλλί" },
  { name: "Πεύκο", colors: "πράσινο, ιβουάρ και κίτρινο" },
];

const actions = [
  { id: "undo", label: "Αναίρεση", path: "M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v2" },
  { id: "redo", label: "Επανάληψη", path: "m15 5 6 6-6 6m6-6H10a6 6 0 0 0-6 6v2" },
  { id: "reset", label: "Επαναφορά αρχικής αφίσας", path: "M3 4v6h6M3.3 10a9 9 0 1 1 .8 6" },
] as const;

function Toolbar({ editor }: { editor: Editor }) {
  const enabled = { undo: editor.canUndo, redo: editor.canRedo, reset: editor.canReset };
  return (
    <header className="topbar">
      <h1 className="brand">
        <svg className="wave" aria-hidden="true" viewBox="0 0 40 32" width="40" height="32"
          fill="none" stroke="currentColor" strokeWidth="5">
          <path d="M1 10C10 10 11 2 20 6S30 12 39 5M1 18C10 18 11 10 20 14S30 20 39 13M1 26C10 26 11 18 20 22S30 28 39 21" />
        </svg>
        Κύμα
        <span className="descriptor">Εργαστήριο αφίσας</span>
      </h1>
      <div className="tools">
        <div className="history" role="group" aria-label="Ιστορικό αλλαγών">
          {actions.map(({ id, label, path }) => (
            <button type="button" className="history-button" key={id} data-testid={id}
              aria-label={label} title={label} disabled={!enabled[id]} onClick={editor[id]}>
              <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"
                fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d={path} />
              </svg>
            </button>
          ))}
        </div>
        <button type="button" className="download" data-testid="export"
          disabled={!editor.canDownload} onClick={editor.download}>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"
            fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5" />
          </svg>
          Λήψη SVG
        </button>
      </div>
    </header>
  );
}

function Check() {
  return (
    <svg className="check" aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"
      fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m3 8 3.3 3.3L13 4.7" />
    </svg>
  );
}

const fields = [
  { id: "title", label: "Τίτλος", error: "Γράψε έναν τίτλο." },
  { id: "venue", label: "Χώρος", error: "Συμπλήρωσε τον χώρο." },
] as const;

function Controls({ draft, change }: Editor) {
  const ink = inks[draft.palette];
  return (
    <section className="panel" aria-label="Επεξεργασία αφίσας">
      <div className="text-fields">
        {fields.map(({ id, label, error }) => {
          const invalid = !validText(draft[id]);
          return (
            <div className="field" key={id}>
              <div className="field-heading">
                <label htmlFor={id}>{label}</label>
                <span className="error" id={id + "-error"} aria-live="polite">
                  {invalid ? (draft[id].trim() ? "Έλεγξε τους χαρακτήρες." : error) : ""}
                </span>
              </div>
              <input type="text" id={id} data-testid={id} required maxLength={36}
                aria-invalid={invalid} aria-describedby={invalid ? id + "-error" : undefined}
                value={draft[id]} onChange={event => change({ [id]: event.currentTarget.value })} />
            </div>
          );
        })}
      </div>

      <section className="illustration" aria-labelledby="art-heading">
        <h2 id="art-heading">Εικονογράφηση</h2>
        <div className="choices art-choices">
          {artwork.map((name, index) => (
            <button type="button" className="choice art-choice" data-testid={"art-" + index}
              key={name} aria-pressed={draft.art === index} onClick={() => change({ art: index })}>
              <svg className="miniature" aria-hidden="true" viewBox="0 0 720 560">
                <rect width="720" height="560" fill={ink.ground} />
                <Scene art={index} ink={ink} intensity={5} />
              </svg>
              <span className="choice-name">{name}</span>
              {draft.art === index ? <Check /> : null}
            </button>
          ))}
        </div>
        <div className="intensity">
          <div className="field-heading">
            <label htmlFor="intensity">Ένταση κίνησης</label>
            <output htmlFor="intensity">{draft.intensity}</output>
          </div>
          <input type="range" id="intensity" data-testid="intensity" min={1} max={9} step={1}
            style={{ "--progress": (draft.intensity - 1) / 8 } as CSSProperties}
            value={draft.intensity} onChange={event => change({ intensity: event.currentTarget.valueAsNumber })} />
        </div>
      </section>

      <section className="colors" aria-labelledby="palette-heading">
        <h2 id="palette-heading">Παλέτα</h2>
        <div className="choices palette-choices">
          {palettes.map(({ name, colors }, index) => (
            <button type="button" className="choice palette-choice" data-testid={"palette-" + index}
              key={name} aria-label={name + ", " + colors} aria-pressed={draft.palette === index}
              onClick={() => change({ palette: index })}>
              <svg className="swatches" aria-hidden="true" viewBox="0 0 90 30" preserveAspectRatio="none">
                <rect width="30" height="30" fill={inks[index].ground} />
                <rect x="30" width="30" height="30" fill={inks[index].paper} />
                <rect x="60" width="30" height="30" fill={inks[index].spot} />
              </svg>
              <span className="choice-name">{name}</span>
              {draft.palette === index ? <Check /> : null}
            </button>
          ))}
        </div>
      </section>

      <button type="button" className="flyers" data-testid="bonus" aria-pressed={draft.flyers}
        onClick={() => change({ flyers: !draft.flyers })}>
        <svg className="four-up" aria-hidden="true" viewBox="0 0 26 32" width="26" height="32"
          fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          <path d="M2 2h9v12H2zM15 2h9v12h-9zM2 18h9v12H2zM15 18h9v12h-9z" />
        </svg>
        <span className="flyer-copy">
          <strong>Φυλλάδια</strong>
          <span>4 αντίτυπα ανά φύλλο για κοπή</span>
        </span>
        <span className="switch" aria-hidden="true" />
      </button>
    </section>
  );
}

export default function Studio() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const editor = useEditor(svgRef);

  return (
    <div className="studio" lang="el">
      <Toolbar editor={editor} />
      <main className="workspace">
        {/* Center the 3:4 sheet, keeping its caption outside the print. */}
        <figure className="canvas">
          <div className="sheet">
            <Poster draft={editor.draft} svgRef={svgRef} />
          </div>
          <figcaption className="dimensions">720 × 960 px</figcaption>
        </figure>
        <Controls {...editor} />
      </main>
      {/* Keep feedback outside the workspace grid so the paper never shifts. */}
      <div className="notice" role="status">{editor.notice}</div>
    </div>
  );
}
