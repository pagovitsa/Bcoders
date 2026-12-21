"use client"

import { useEffect, useRef, useState } from "react"

const states = {
  held: "Σε παύση", failed: "Αποτυχία", running: "Σε εξέλιξη", queued: "Στην ουρά", done: "Ολοκλήρωση",
}

type Job = {
  id: string
  title: string
  kind: "project" | "research"
  status: keyof typeof states
  step: string
  worker: string
  reviewer: string
  reason: string
  receipt: string | null
  updatedAt: string
  events: { at: string; actor: string; message: string }[]
}
type Role = { id: number; name: string; office: string; reviewer: number }
type Snapshot = {
  generatedAt: string
  paused: boolean
  ai: { allowed: boolean; reason: string; remaining: number | null; reserve: number }
  jobs: Job[]
  roles: Role[]
}

const date = new Intl.DateTimeFormat("el-GR", {
  timeZone: "Europe/Athens", dateStyle: "medium", timeStyle: "medium",
})

function Stamp({ at }: { at: string }) {
  return <time dateTime={at}>{date.format(new Date(at))}</time>
}

function readSnapshot(): Snapshot | string {
  const raw = document.getElementById("snapshot")?.textContent?.trim()
  if (!raw) return "Δεν υπάρχει στιγμιότυπο. Άνοιξε το αρχείο που δημιούργησε η τοπική υπηρεσία."
  const validTime = (at: string) => typeof at === "string" && Number.isFinite(Date.parse(at))
  const strings = (...values: unknown[]) => values.every(value => typeof value === "string")
  try {
    const data: Snapshot = JSON.parse(raw)
    const { ai, jobs, roles } = data
    if (validTime(data.generatedAt) && typeof data.paused === "boolean" &&
        typeof ai.allowed === "boolean" && strings(ai.reason) && ai.reserve === 10 &&
        (ai.remaining === null || (Number.isFinite(ai.remaining) && ai.remaining >= 0 && ai.remaining <= 100)) &&
        Array.isArray(jobs) && jobs.every(job =>
          strings(job.id, job.title, job.step, job.worker, job.reviewer, job.reason, job.status) &&
          (job.kind === "project" || job.kind === "research") && Object.keys(states).includes(job.status) &&
          (job.receipt === null || strings(job.receipt)) && validTime(job.updatedAt) &&
          Array.isArray(job.events) && job.events.every(event => validTime(event.at) && strings(event.actor, event.message))) &&
        Array.isArray(roles) && roles.every(role => strings(role.name, role.office) &&
          Number.isInteger(role.id) && Number.isInteger(role.reviewer))) return data
  } catch {
    // A damaged export must not look like a healthy, empty queue.
  }
  return "Το στιγμιότυπο είναι ελλιπές ή κατεστραμμένο. Χρειάζεται νέα εξαγωγή."
}

function Overview({ data }: { data: Snapshot }) {
  const { ai, paused } = data
  return <section className="overview" aria-label="Κατάσταση κατά την εξαγωγή">
    <div>
      <span>Τοπική υπηρεσία</span>
      <strong className={paused ? "held" : ""}>{paused ? "Γενική παύση" : "Χωρίς γενική παύση"}</strong>
    </div>
    <div>
      <span>Διαθεσιμότητα Codex Pro</span>
      <strong className={ai.allowed ? "" : "held"}>{ai.allowed ? "Επιτρέπεται η ανάθεση" : "Παύση αναθέσεων"}</strong>
      {ai.reason && <small>{ai.reason}</small>}
    </div>
    <div>
      <span>Υπόλοιπο · εφεδρεία {ai.reserve}%</span>
      {ai.remaining === null ? <strong>Άγνωστο</strong> :
        <strong className={ai.remaining <= ai.reserve ? "held" : ""}>{ai.remaining}%
          <meter aria-label="Υπόλοιπο Codex Pro" min={0} max={100} low={ai.reserve} optimum={100} value={ai.remaining} />
        </strong>}
    </div>
  </section>
}

function Evidence({ job }: { job: Job }) {
  const approved = job.status === "done" && job.receipt?.trim()
  const issue = job.status === "held" || job.status === "failed"
  return <>
    <div className="line"><code>{job.id}</code><span className={job.status}>{job.status === "done" ? "Ολοκληρώθηκε" : states[job.status]}</span></div>
    <h2>{job.title}</h2>
    <small>Ενημέρωση · <Stamp at={job.updatedAt} /></small>
    {(issue || job.reason) && <p className={issue ? "notice" : ""}>
      <b>{job.status === "held" ? "Αιτία παύσης" : job.status === "failed" ? "Αιτία αποτυχίας" : "Αιτιολογία"}</b>
      {job.reason || "Δεν καταγράφηκε αιτία."}
    </p>}
    <dl>
      <div><dt>Στάδιο</dt><dd>{job.step || "Άγνωστο"}</dd></div>
      <div><dt>Έγκριση</dt><dd className={approved ? "done" : ""}>{approved ? "Επιβεβαιωμένη" : "Μη επιβεβαιωμένη"}</dd></div>
      <div><dt>Εκτελεστής</dt><dd>{job.worker || "Δεν ορίστηκε"}</dd></div>
      <div><dt>Ελεγκτής</dt><dd>{job.reviewer || "Δεν ορίστηκε"}</dd></div>
    </dl>
    <div className="receipt">Αποδεικτικό παράδοσης
      {job.receipt?.trim() ? <code>{job.receipt}</code> : <strong>Δεν υπάρχει αποδεικτικό.</strong>}
    </div>
    <h3>Ιστορικό εργασίας</h3>
    {job.events.length === 0 ? <small>Δεν καταγράφηκαν συμβάντα.</small> :
      <ol>{job.events.map((event, index) => <li key={index}>
        <div className="line"><b>{event.actor}</b><small><Stamp at={event.at} /></small></div>
        {event.message}
      </li>)}</ol>}
  </>
}

function fold(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/ς/g, "σ").trim()
}

function Jobs({ jobs }: { jobs: Job[] }) {
  const [filter, setFilter] = useState("all")
  const [query, setQuery] = useState("")
  const [selected, setSelected] = useState("")
  const detail = useRef<HTMLElement>(null)
  const current = useRef<HTMLButtonElement>(null)
  const needle = fold(query)
  const matched = jobs.filter(job => fold([job.id, job.title, job.worker, job.reviewer].join(" ")).includes(needle))
  const groups = Object.entries(states).map(([id, name]) => ({ id, name, rows: matched.filter(job => job.status === id) }))
  const filters = [{ id: "all", name: "Όλες", rows: groups.flatMap(group => group.rows) }, ...groups]
  const visible = filters.find(group => group.id === filter)?.rows ?? []
  const job = visible.find(item => item.id === selected) ?? visible[0]
  if (!jobs.length) return <p className="empty">Η ουρά ήταν κενή κατά την εξαγωγή.</p>
  return <>
    <div className="counts" role="group" aria-label="Φίλτρο κατάστασης">
      {filters.map(({ id, name, rows }) =>
        <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>
          <strong className={id}>{rows.length}</strong>{name}
        </button>)}
    </div>
    <div className="work">
      <div className="queue">
        <div className="search">
          <label htmlFor="find">Αναζήτηση εργασίας</label>
          <input id="find" type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Τίτλος, κωδικός ή όνομα" />
          <small role="status">Προβολή {visible.length} από {jobs.length}</small>
        </div>
        <div className="rows">
          {visible.map(item => <button key={item.id} ref={item === job ? current : null}
            aria-pressed={item === job} aria-controls="job"
            onClick={() => { setSelected(item.id); requestAnimationFrame(() => detail.current?.focus()) }}>
            <span className="line">
              <span>{item.kind === "project" ? "Έργο" : "Έρευνα"}</span>
              <span className={item.status}>{item.status === "done" ? "Ολοκληρώθηκε" : states[item.status]}</span>
            </span>
            <b>{item.title}</b><code>{item.id}</code>
          </button>)}
        </div>
      </div>
      {job ? <article id="job" ref={detail} tabIndex={-1} aria-label={job.title}>
        <Evidence job={job} />
        <button className="back" onClick={() => current.current?.focus()}>↑ Επιστροφή στη λίστα</button>
      </article> : <p className="empty">Δεν βρέθηκε εργασία. Άλλαξε το φίλτρο ή την αναζήτηση.</p>}
    </div>
  </>
}

function Roles({ roles }: { roles: Role[] }) {
  const [query, setQuery] = useState("")
  const [office, setOffice] = useState("")
  const names = new Map(roles.map(role => [role.id, role.name]))
  const needle = fold(query)
  const visible = roles.filter(role => (!office || role.office === office) &&
    fold([role.id, role.name, role.office].join(" ")).includes(needle))
  return <section aria-label="Κατάλογος ρόλων" className="catalog">
    <div className="line">
      <label>Αναζήτηση ρόλου<input type="search" value={query} onChange={e => setQuery(e.target.value)} /></label>
      <label>Γραφείο<select value={office} onChange={e => setOffice(e.target.value)}>
        <option value="">Όλα τα γραφεία</option>
        {Array.from(new Set(roles.map(role => role.office))).map(name => <option key={name}>{name}</option>)}
      </select></label>
    </div>
    <p role="status">{visible.length ? `Προβολή ${visible.length} από ${roles.length} ρόλους` : "Δεν βρέθηκαν ρόλοι."}</p>
    {visible.map(role => <div key={role.id} className="role">
      <b>{role.id} · {role.name}</b><span>{role.office}</span>
      <span>Έλεγχος από {names.get(role.reviewer) ?? `#${role.reviewer}`}</span>
    </div>)}
  </section>
}

export default function Studio() {
  const [snapshot, setSnapshot] = useState<Snapshot | string | null>(null)
  const [catalog, setCatalog] = useState(false)
  useEffect(() => { setSnapshot(readSnapshot()) }, [])
  const data = typeof snapshot === "object" ? snapshot : null
  return <div className="studio" lang="el">
    <style>{styles}</style>
    <header><div className="wrap">
      <div className="brand">
        <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
          <path fill="currentColor" d="M1 1h19a6 6 0 0 1 0 12H1l6-6zm0 16h22a6 6 0 0 1 0 12H1l6-6z" />
        </svg>Bcoders
      </div>
      {data && <nav aria-label="Προβολές">
        <button aria-pressed={!catalog} onClick={() => setCatalog(false)}>Εργασίες</button>
        <button aria-pressed={catalog} onClick={() => setCatalog(true)}>Ρόλοι ({data.roles.length})</button>
      </nav>}
      <span className="private">Ιδιωτικό αντίγραφο</span>
    </div></header>
    <main className="wrap">
      <div className="line intro">
        <h1>{catalog ? "Κατάλογος ρόλων" : "Εποπτεία εργασιών"}</h1>
        {data && <small>Στιγμιότυπο · <Stamp at={data.generatedAt} /> · Ώρα Ελλάδας</small>}
      </div>
      {!data ? <p className="empty" role="status">{snapshot === null ? "Ανάγνωση στιγμιότυπου…" : String(snapshot)}</p> :
        catalog ? <Roles roles={data.roles} /> : <><Overview data={data} /><Jobs jobs={data.jobs} /></>}
      <footer>Τοπική προβολή μόνο για ανάγνωση. Τα στοιχεία δεν ανανεώνονται αυτόματα.</footer>
    </main>
  </div>
}

const styles = `
body{margin:0}
.studio{
  --paper:#f5f7f3;--ink:#172e35;--dim:#4b6061;--rule:#d1dad6;--teal:#086858;
  --light:#e3f1e9;--warn:#923509;--nav:#102d34;--gap:clamp(1rem,3vw,2rem);
  min-height:100vh;background:var(--paper);color:var(--ink);font:1rem/1.5 "Segoe UI",Arial,sans-serif;
  font-variant-numeric:tabular-nums;overflow-wrap:anywhere;
}
.studio *{box-sizing:border-box;min-width:0}
.studio .wrap{width:min(76rem,100% - var(--gap) * 2);margin:auto}
.studio header{background:var(--nav);color:white}
.studio header .wrap,.studio .brand,.studio nav,.studio .line{display:flex;align-items:center;gap:1rem;flex-wrap:wrap}
.studio .brand{gap:.5rem;font-size:1.375rem;font-weight:700;letter-spacing:-.04em}
.studio .brand svg{color:#96ebbe}
.studio .private{margin-left:auto;color:#cfebdf;font-size:.875rem}
.studio button,.studio input,.studio select{font:inherit;color:inherit;min-height:2.75rem;background:white}
.studio button{border:0;cursor:pointer;padding:.5rem .75rem;line-height:1.3}
.studio :focus-visible{outline:3px solid #bb4b09;outline-offset:3px}
.studio header .wrap{min-height:4rem}
.studio nav{margin-left:2rem;gap:.5rem}
.studio nav button{min-height:4rem;background:none;color:#c9e2d7;border-bottom:3px solid transparent;font-weight:600}
.studio nav button[aria-pressed=true]{border-color:#96ebbe;color:white}
.studio nav button:hover{background:#234952}
.studio nav button:focus-visible{outline-color:#ffbe87;outline-offset:-4px}
.studio .line{justify-content:space-between;gap:.5rem}
.studio .intro{padding:var(--gap) 0 1.25rem}
.studio h1,.studio h2,.studio h3{margin:0;line-height:1.22;letter-spacing:-.03em}
.studio h1{font-size:clamp(1.625rem,3vw,2.25rem)}
.studio h2{font-size:clamp(1.375rem,2vw,1.75rem);margin:.75rem 0 .375rem}
.studio h3{font-size:1.125rem;margin:1.5rem 0 1rem}
.studio small,.studio footer,.studio dt,.studio .receipt,.studio .overview span{font-size:.875rem;color:var(--dim)}
.studio code{font: .875rem/1.45 ui-monospace,monospace;color:var(--dim)}
.studio .overview,.studio .counts,.studio .work,.studio .catalog,.studio .empty{
  display:grid;border:1px solid var(--rule);border-radius:.625rem;background:white;margin:0 0 1rem;
}
.studio .overview{grid-template-columns:1fr 1.5fr 1fr;padding:1rem 0}
.studio .overview>div{padding:0 1.25rem}
.studio .overview>div+div{border-left:1px solid var(--rule)}
.studio .overview strong{display:flex;align-items:center;gap:.75rem;margin:.125rem 0}
.studio meter{width:9rem;height:1.125rem}
.studio .counts{grid-template-columns:repeat(6,1fr);padding:.375rem;gap:.25rem}
.studio .counts button{border-radius:.375rem;font-size:.875rem}
.studio .counts strong{display:block;font-size:1.5rem}
.studio .counts button:hover,.studio .rows button:hover{background:var(--paper)}
.studio .counts button[aria-pressed=true]{background:var(--nav);color:white}
.studio .counts button[aria-pressed=true] strong{color:inherit}
.studio .held,.studio .failed,.studio .running,.studio .queued,.studio .done{font-weight:700}
.studio .held{color:var(--warn)}.studio .failed{color:#ac2527}.studio .running{color:#205aa2}
.studio .queued{color:var(--dim)}.studio .done{color:var(--teal)}
.studio .work{grid-template-columns:minmax(18rem,32%) 1fr}
.studio .queue{border-right:1px solid var(--rule)}
.studio .search{padding:1.25rem}
.studio label{display:block;font-weight:600}
.studio input,.studio select{display:block;width:100%;margin:.375rem 0;padding:.5rem .625rem;border:1px solid #738582;border-radius:.375rem;font-weight:400}
.studio .rows{max-height:34rem;overflow:auto;scroll-padding:.5rem}
.studio .rows button{display:block;width:100%;padding:1rem 1.25rem;text-align:left;border-top:1px solid var(--rule)}
.studio .rows button:focus-visible{outline-offset:-4px}
.studio .rows button[aria-pressed=true]{background:var(--light);box-shadow:inset 4px 0 var(--teal)}
.studio .rows .line,.studio article>.line{font-size:.875rem;color:var(--dim)}
.studio .rows b,.studio article p b{display:block;margin:.375rem 0}
.studio article,.studio .empty,.studio .catalog{padding:var(--gap);align-content:start}
.studio article{scroll-margin:1rem}
.studio .notice{background:#fff4e5;color:#793008;border-left:3px solid #bd570f;padding:.625rem 1rem 1rem}
.studio dl{display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin:1.25rem 0;border-top:1px solid var(--rule);padding-top:1rem}
.studio dd{margin:0;font-weight:600}
.studio .receipt{padding:.75rem 1rem;background:var(--paper);border-radius:.375rem}
.studio .receipt strong,.studio .receipt code{display:block;color:var(--ink);margin-top:.25rem}
.studio ol{list-style:none;padding:0 0 0 .375rem;margin:0}
.studio li{position:relative;padding:0 0 1rem 1.25rem;border-left:2px solid var(--rule)}
.studio li:last-child{border-color:transparent;padding-bottom:0}
.studio li:before{content:"";position:absolute;left:-.375rem;top:.375rem;width:.625rem;height:.625rem;border-radius:50%;background:var(--teal)}
.studio .back{display:block;margin-top:1rem;padding-left:0;color:var(--teal);text-decoration:underline;text-underline-offset:.25rem}
.studio .catalog label{flex:1}
.studio .role{display:grid;grid-template-columns:1fr 1fr 1fr;gap:1rem;border-top:1px solid var(--rule);padding:.875rem 0}
.studio .role span{color:var(--dim)}
.studio footer{padding:.5rem 0 2.5rem}
@media(max-width:50rem){
  .studio nav{margin-left:0}
  .studio .work{grid-template-columns:1fr}
  .studio .queue{border-right:none;border-bottom:1px solid var(--rule)}
  .studio .rows{max-height:13rem}
  .studio .counts{grid-template-columns:repeat(3,1fr)}
  .studio .overview>div{padding:0 .875rem}
  .studio .role{grid-template-columns:1fr;gap:.125rem}
}
@media(max-width:40rem){
  .studio header .wrap{padding-top:.75rem;gap:.25rem}
  .studio nav{width:100%;order:1}
  .studio nav button{min-height:3rem;padding:.5rem}
  .studio .private{font-size:.75rem}
  .studio .overview{grid-template-columns:1fr;padding:.375rem 1rem}
  .studio .overview>div{padding:.625rem 0;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:.125rem .5rem}
  .studio .overview>div+div{border-left:0;border-top:1px solid var(--rule)}
  .studio .overview small{width:100%}
  .studio meter{width:4rem}
  .studio .counts button{padding:.375rem .125rem;font-size:.8125rem}
  .studio .counts strong{font-size:1.25rem}
  .studio .search,.studio .rows button{padding:.75rem 1rem}
  .studio .catalog label{flex-basis:100%}
}
`
