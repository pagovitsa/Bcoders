import { tour } from "../lib/guide"

export default async function Guide({ searchParams }: {
  searchParams: Promise<{ order?: string }>
}) {
  const short = (await searchParams).order === "short"
  const stops = await tour()
  if (short) stops.sort((a, b) => a.minutes - b.minutes)
  return <main>
    <p>Μουσείο Τεχνών</p>
    <h1>Ακουστικός οδηγός</h1>
    <nav aria-label="Σειρά ακρόασης">
      <a href="/" aria-current={!short ? "page" : undefined}>Σειρά έκθεσης</a>
      <a href="/?order=short" aria-current={short ? "page" : undefined}>Μικρότερη διάρκεια</a>
    </nav>
    <ol>
      {stops.map(stop => <li key={stop.id} data-minutes={stop.minutes}>
        <h2>{stop.title}</h2>
        <span>{stop.minutes} λεπτά</span>
        {stop.transcript?.trim() && <details>
          <summary>Απομαγνητοφώνηση</summary>
          <p>{stop.transcript}</p>
        </details>}
      </li>)}
    </ol>
  </main>
}
