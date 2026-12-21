'use client';

import { days, initial, names, prices, total, valid, visible } from './model';
import { useSaved } from './useSaved';
import Art from './Art';
import Insight from './Insight';

const paths = {
  sprout: 'M12 22v-6C12 9 16 4 22 3c0 7-3 11-10 12M12 19C5 19 2 15 2 9c6 0 10 4 10 10Z',
  reset: 'M3 4v6h6M3 10a9 9 0 1 1 1 7',
  light: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0Z',
  water: 'M12 2C10 6 5 11 5 15a7 7 0 0 0 14 0c0-4-5-9-7-13ZM8.5 15q0 2 2 3',
  heart: 'M12 21C9 18 2 14 2 8a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 6-7 10-10 13Z',
  remove: 'M6 6l12 12M6 18 18 6',
};

function Icon({ name }: { name: keyof typeof paths }) {
  return <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[name]} />
  </svg>;
}

const filters = [
  { key: 'light', title: 'Φως', icon: 'light', options: [[0, 'Όλα'], [1, 'Λίγο'], [2, 'Πολύ']] },
  { key: 'gap', title: 'Πότισμα κάθε', icon: 'water', options: [[0, 'Όλα'], [7, '7+ μέρες'], [14, '14+ μέρες']] },
] as const;

export default function Studio() {
  const { state, update, ready, volatile } = useSaved(initial, valid);
  const { picks } = state;
  const results = visible(state);
  const cost = total(state);
  const full = picks.length === 3;

  function remove(id: number) {
    update({ ...state, picks: picks.filter(i => i !== id) });
  }

  return <main data-ready={ready}>
    <header>
      <h1><Icon name="sprout" />Ρίζα</h1>
      <span>Φυτά εσωτερικού χώρου</span>
      <button data-testid="reset" onClick={() => update(initial)}><Icon name="reset" />Επαναφορά</button>
    </header>
    {volatile && <p role="alert" data-testid="volatile">Οι αλλαγές είναι προσωρινές και θα χαθούν με την ανανέωση.</p>}
    <div className="studio">
      <section className="filters" aria-label="Φίλτρα">
        {filters.map(({ key, title, icon, options }) => <fieldset key={key}>
          <legend><Icon name={icon} />{title}</legend>
          <div>{options.map(([value, label]) => <button key={value} data-testid={`${key}-${value}`}
            aria-pressed={state[key] === value} onClick={() => update({ ...state, [key]: value })}>
            {label}
          </button>)}</div>
        </fieldset>)}
        <span data-testid="count" aria-live="polite" data-value={results.length}>
          {results.length} {results.length === 1 ? 'φυτό' : 'φυτά'}
        </span>
      </section>

      <aside aria-label="Η συλλογή μου">
        <section className="collection">
          <h2>Η συλλογή μου <small>{picks.length} / 3</small></h2>
          {!picks.length && <Icon name="sprout" />}
          <p>{full ? 'Αφαίρεσε ένα φυτό για να προσθέσεις άλλο.' : 'Πάτησε την καρδιά για να διαλέξεις έως 3 φυτά.'}</p>
          <ul>{picks.map(i => <li key={i}>
            {names[i]} <span>{prices[i]} €</span>
            <button data-testid={`remove-${i}`} aria-label={`Αφαίρεση · ${names[i]}`} onClick={() => remove(i)}>
              <Icon name="remove" />
            </button>
          </li>)}</ul>
          <div className="sum" aria-live="polite">Σύνολο <strong data-testid="total" data-value={cost}>{cost} €</strong></div>
        </section>
        <Insight state={state} />
      </aside>

      <section className="plants" aria-label="Φυτά">
        {results.map(i => {
          const picked = picks.includes(i);
          return <article key={i} className={picked ? 'picked' : ''}>
            <div className={`art tone-${i}`}><Art id={i} /></div>
            <div className="caption">
              <h2>{names[i]} <span>{prices[i]} €</span></h2>
              <div className="care">
                <span><Icon name="light" />{i < 3 ? 'Λίγο' : 'Πολύ'} φως</span>
                <span><Icon name="water" />Ανά {days[i]} μέρες</span>
              </div>
            </div>
            <button className="favorite" data-testid={`toggle-${i}`} aria-pressed={picked}
              aria-label={`Αγαπημένο · ${names[i]}`} disabled={full && !picked}
              onClick={() => picked ? remove(i) : update({ ...state, picks: [...picks, i] })}>
              <Icon name="heart" />
            </button>
          </article>;
        })}
        {!results.length && <div data-testid="empty">
          <h2>Κανένα φυτό με αυτά τα φίλτρα</h2>
          <p>Τα φυτά με λίγο φως χρειάζονται νερό κάθε 5 έως 9 μέρες.</p>
          <button onClick={() => update({ ...initial, picks })}>Καθαρισμός φίλτρων</button>
        </div>}
      </section>
    </div>
  </main>;
}
