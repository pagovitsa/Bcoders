'use client'

import { Art } from './Art'
import { Poster } from './Poster'
import { colors, isLabel, paints, scenes } from './model'
import { useStudio } from './useStudio'

const paths = {
  undo: 'M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v2',
  redo: 'm15 5 6 6-6 6m6-6H10a6 6 0 0 0-6 6v2',
  reset: 'M4 5v6h6M4 11a8.4 8.4 0 1 1 1 6',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  ticket: 'M2 5h20v4a3 3 0 0 0 0 6v4H2v-4a3 3 0 0 0 0-6zM15 5v2m0 4v2m0 4v2',
  check: 'm5 12 4 4L19 6',
}

function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  )
}

export default function Studio() {
  const { state, posterRef, change, undo, redo, reset, save, canUndo, canRedo, canSave, stored } = useStudio()
  const actions = [
    { id: 'undo', label: 'Αναίρεση', act: undo, disabled: !canUndo },
    { id: 'redo', label: 'Ακύρωση αναίρεσης', act: redo, disabled: !canRedo },
    { id: 'reset', label: 'Επαναφορά αρχικής αφίσας', act: reset, disabled: false },
  ] as const

  return (
    <div className="studio" lang="el">
      <header className="masthead">
        <h1>
          <svg width="40" height="32" viewBox="0 0 40 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="5">
            {[7, 16, 25].map(y => <path key={y} d={`M2 ${y + 3}q9-12 18-3t18-3`} />)}
          </svg>
          Κύμα<span>Εργαστήριο αφίσας</span>
        </h1>
        <div className="tools">
          {actions.map(({ id, label, act, disabled }) => (
            <button key={id} data-testid={id} aria-label={label} title={label} disabled={disabled} onClick={act}>
              <Icon name={id} />
            </button>
          ))}
          <button data-testid="export" className="download" aria-label="Λήψη SVG" onClick={save} disabled={!canSave}>
            <Icon name="download" /><span>Λήψη</span> SVG
          </button>
        </div>
      </header>
      <main className="bench">
        <section className="board" aria-label="Προεπισκόπηση αφίσας">
          <svg className="dots" width="100%" height="100%" aria-hidden="true">
            <pattern id="board-dots" width="18" height="18" patternUnits="userSpaceOnUse">
              <circle cx="9" cy="9" r="0.9" fill="#cfd0cb" />
            </pattern>
            <rect width="100%" height="100%" fill="url(#board-dots)" />
          </svg>
          <div className="sheet">
            <Poster state={state} ref={posterRef} />
            {['tl', 'tr', 'bl', 'br'].map(corner => (
              <svg key={corner} className={`trim ${corner}`} width="18" height="18" aria-hidden="true">
                <path d="M17.5 0v12M0 17.5h12" stroke="currentColor" />
              </svg>
            ))}
            <div className="sheet-info">
              720 × 960
              {stored && <span><Icon name="check" />Αποθηκεύτηκε τοπικά</span>}
            </div>
          </div>
        </section>
        <aside className="inspector" aria-label="Ρυθμίσεις αφίσας">
          <section className="texts">
            {(['title', 'venue'] as const).map(field => {
              const invalid = !isLabel(state[field])
              return (
                <div key={field}>
                  <label htmlFor={field}>
                    {field === 'title' ? 'Τίτλος' : 'Χώρος'}
                    <small aria-hidden="true">{state[field].length} / 36</small>
                  </label>
                  <input id={field} data-testid={field} type="text" maxLength={36} required
                    value={state[field]} onChange={e => change({ [field]: e.currentTarget.value })}
                    aria-invalid={invalid} aria-describedby={invalid ? field + '-error' : undefined} />
                  {invalid && (
                    <p role="alert" id={field + '-error'}>
                      {state[field].trim() ? 'Αφαίρεσε τους μη εκτυπώσιμους χαρακτήρες.'
                        : field === 'title' ? 'Γράψε τον τίτλο της εκδήλωσης.' : 'Συμπλήρωσε τον χώρο της εκδήλωσης.'}
                    </p>
                  )}
                </div>
              )
            })}
          </section>
          {(['art', 'palette'] as const).map(group => (
            <section key={group} aria-labelledby={group}>
              <h2 id={group}>{group === 'art' ? 'Εικονογράφηση' : 'Παλέτα'}</h2>
              <div className="plates">
                {(group === 'art' ? scenes : colors).map((name, i) => (
                  <button key={name} data-testid={`${group}-${i}`} aria-pressed={state[group] === i}
                    onClick={() => change({ [group]: i })}>
                    <span className="sample" style={{ backgroundColor: paints[state.palette].paper }}>
                      {group === 'art' ? (
                        <svg viewBox="0 0 720 560" aria-hidden="true">
                          <Art art={i} intensity={5} paint={paints[state.palette]} />
                        </svg>
                      ) : (
                        Object.entries(paints[i]).map(([key, color]) => (
                          <i key={key} style={{ backgroundColor: color }} />
                        ))
                      )}
                      {state[group] === i && <b><Icon name="check" /></b>}
                    </span>
                    {name}
                  </button>
                ))}
              </div>
            </section>
          ))}
          <section>
            <label htmlFor="intensity">Ένταση<output htmlFor="intensity">{state.intensity}</output></label>
            <input id="intensity" data-testid="intensity" type="range" min={1} max={9} step={1}
              value={state.intensity} onChange={e => change({ intensity: e.currentTarget.valueAsNumber })} />
          </section>
          <section>
            <button data-testid="bonus" className="ticket" aria-pressed={state.bonus}
              aria-describedby="invitations" onClick={() => change({ bonus: !state.bonus })}>
              <Icon name="ticket" />Αποσπώμενες προσκλήσεις<span aria-hidden="true" />
            </button>
            <p id="invitations">Στο κάτω μέρος μπαίνουν κάρτες με τίτλο, χώρο και ημερομηνία. Κόβονται στη διακεκομμένη γραμμή.</p>
          </section>
        </aside>
      </main>
    </div>
  )
}
