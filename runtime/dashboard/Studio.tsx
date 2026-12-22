"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"

const states = {
  held: "Σε παύση", failed: "Αποτυχία", running: "Σε εξέλιξη", queued: "Στην ουρά", done: "Ολοκλήρωση", cancelled: "Ακύρωση",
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
type Specialty = { id: number; name: string; available: boolean; inRoute: boolean }
type Snapshot = {
  generatedAt: string
  paused: boolean
  ai: { allowed: boolean; reason: string }
  jobs: Job[]
  roles: Role[]
  specialties?: Specialty[]
}

const captions = {
  submit: "Υποβολή στόχου", pause: "Παύση", resume: "Επανέναρξη", cancel: "Ακύρωση εργασίας",
  review: "Επανεξέταση", approve: "Έγκριση", priority: "Αλλαγή προτεραιότητας",
  "pro-pause": "Παύση AI", "pro-resume": "Επανέλεγχος και επανέναρξη AI",
}
type Action = keyof typeof captions
type Command = { action: Action; project: string; priority?: number; fixture?: string; goal?: string }
type LiveJob = Job & {
  generation: number; priority: number; profile: string; fixture: string
  seconds: number; qa: string; next: string
  needsOwner: boolean; actions: string[]; dependencies?: string[]; alternatives?: string[]
}
type Live = Omit<Snapshot, "jobs"> & {
  demoGoals: Record<"hotel" | "hotel-full", string>
  version: number; profile: "local-test" | "local-pro"; healthy: boolean
  heartbeat: string | null; daily: string; jobs: LiveJob[]
  metrics: {
    cpu: number; freeMiB: number; diskMiB: number; backupAt: string | null
    uptimeSeconds: number; oldestSeconds: number; gaps: number; workers: number; aiActive: boolean
    interruptions?: {at: string; message: string}[]
    deliveriesToday?: number; failuresToday?: number
  }
  ai: Snapshot["ai"] & {
    connection?: "confirmed" | "denied" | "unknown" | "paused"
    checkedAt: string | null; reasons: string[]
    plan?: string | null
    nextAt: string | null; auth: string | null; proOnly: boolean
    otherAuthAttempted: boolean | null; paused: boolean
  }
}
type Controls = { data: Live; disabled: boolean; send: (command: Command) => void }

const date = new Intl.DateTimeFormat("el-GR", {
  timeZone: "Europe/Athens", dateStyle: "medium", timeStyle: "medium", hour12: false,
})

function Stamp({ at }: { at: string }) {
  return <time dateTime={at}>{date.format(new Date(at))}</time>
}

const validTime = (at: string) => typeof at === "string" && Number.isFinite(Date.parse(at))
const optionalTime = (at: string | null) => at === null || validTime(at)
const strings = (...values: unknown[]) => values.every(value => typeof value === "string")
const labels = (values: unknown) => Array.isArray(values) && values.every(value => typeof value === "string")
const natural = (value: number) => Number.isSafeInteger(value) && value >= 0
const measure = (value: number) => Number.isFinite(value) && value >= 0

function validSnapshot(data: Snapshot) {
    const { ai, jobs, roles } = data
    return validTime(data.generatedAt) && typeof data.paused === "boolean" &&
        typeof ai.allowed === "boolean" && strings(ai.reason) &&
        Array.isArray(jobs) && jobs.every(job =>
          strings(job.id, job.title, job.step, job.worker, job.reviewer, job.reason, job.status) &&
          (job.kind === "project" || job.kind === "research") && Object.keys(states).includes(job.status) &&
          (job.receipt === null || strings(job.receipt)) && validTime(job.updatedAt) &&
          Array.isArray(job.events) && job.events.every(event => validTime(event.at) && strings(event.actor, event.message))) &&
        new Set(jobs.map(job => job.id)).size === jobs.length &&
        (data.specialties === undefined || (Array.isArray(data.specialties) && data.specialties.length === 8 &&
          data.specialties.every(s => Number.isInteger(s.id) && strings(s.name) && typeof s.available === "boolean" && typeof s.inRoute === "boolean") &&
          new Set(data.specialties.map(s => s.id)).size === data.specialties.length)) &&
        Array.isArray(roles) && roles.every(role => strings(role.name, role.office) &&
          Number.isInteger(role.id) && Number.isInteger(role.reviewer))
}

function validLive(data: Live) {
  const { ai, metrics: m } = data
  return validSnapshot(data) && [data.demoGoals?.hotel, data.demoGoals?.["hotel-full"]]
    .every(goal => typeof goal === "string" && goal.trim().length > 0) &&
    natural(data.version) && ["local-test", "local-pro"].includes(data.profile) &&
    typeof data.healthy === "boolean" && optionalTime(data.heartbeat) && strings(data.daily) &&
    [m.cpu, m.freeMiB, m.diskMiB, m.uptimeSeconds, m.oldestSeconds, m.gaps, m.workers].every(measure) &&
    typeof m.aiActive === "boolean" && optionalTime(m.backupAt) &&
    (m.interruptions === undefined || (Array.isArray(m.interruptions) &&
      m.interruptions.every(entry => validTime(entry.at) && strings(entry.message)))) &&
    optionalTime(ai.checkedAt) && optionalTime(ai.nextAt) && labels(ai.reasons) &&
    (ai.connection === undefined || ["confirmed","denied","unknown","paused"].includes(ai.connection)) &&
    (ai.auth === null || strings(ai.auth)) && strings(ai.plan ?? "") &&
    natural(m.deliveriesToday ?? 0) && natural(m.failuresToday ?? 0) &&
    typeof ai.paused === "boolean" && typeof ai.proOnly === "boolean" &&
    (ai.otherAuthAttempted === null || typeof ai.otherAuthAttempted === "boolean") &&
    data.jobs.every(job => job.id.trim() && !["all", ".", ".."].includes(job.id) &&
      natural(job.priority) && job.priority <= 9 && natural(job.generation) &&
      strings(job.profile, job.fixture, job.qa, job.next) && measure(job.seconds) &&
      typeof job.needsOwner === "boolean" && labels(job.actions) &&
      (job.dependencies === undefined || labels(job.dependencies)) &&
      (job.alternatives === undefined || labels(job.alternatives)))
}

function Overview({ data, live }: { data: Snapshot; live: Live | undefined }) {
  const { ai, paused } = data
  const canAssign = ai.allowed && !paused && !live?.ai.paused
  return <section className="overview" aria-label="Κατάσταση κατά την εξαγωγή">
    <div>
      <span>Τοπική υπηρεσία</span>
      {live && <strong className={live.healthy ? "" : "failed"}>{live.healthy ? "Σε λειτουργία" : "Πρόβλημα λειτουργίας"}</strong>}
      <strong className={paused ? "held" : ""}>{paused ? "Γενική παύση" : "Χωρίς γενική παύση"}</strong>
      {live && <small>Τοπικοί εκτελεστές · {live.metrics.workers}</small>}
    </div>
    <div>
      <span>Διαθεσιμότητα Codex Pro</span>
      <strong className={canAssign ? "" : "held"}>{canAssign ? "Επιτρέπεται η ανάθεση" : "Παύση αναθέσεων"}</strong>
      {live?.ai.connection && <small>Σύνδεση · {({
        confirmed:"Πρόσφατη επιβεβαίωση", denied:"Ρητή άρνηση", unknown:"Άγνωστη κατάσταση", paused:"Σε παύση",
      })[live.ai.connection]}<br /></small>}
      {ai.reason && <small>{ai.reason}</small>}
    </div>
    <div>
      <span>Εργασίες που χρειάζονται εμένα</span>
      {live ? <strong>{live.jobs.filter(job => job.needsOwner).length}</strong> : <strong>Άγνωστο</strong>}
      {live && <small>Σήμερα · {live.metrics.deliveriesToday ?? "άγνωστες"} {live.metrics.deliveriesToday === 1 ? "παράδοση" : "παραδόσεις"}, {live.metrics.failuresToday ?? "άγνωστες"} {live.metrics.failuresToday === 1 ? "αποτυχία" : "αποτυχίες"}</small>}
    </div>
  </section>
}

function Fact({ name, children }: { name: string; children: ReactNode }) {
  return <div><dt>{name}</dt><dd>{children === "" || children == null ? "Άγνωστο" : children}</dd></div>
}

function duration(seconds: number) {
  return seconds < 60 ? `${Math.round(seconds * 10) / 10} δευτ.` : `${Math.floor(seconds / 3600)} ώρ. ${Math.floor(seconds / 60) % 60} λ.`
}

function System({ data }: { data: Live }) {
  const { metrics: m, ai } = data
  const age = m.backupAt && (Date.parse(data.generatedAt) - Date.parse(m.backupAt)) / 1000
  return <div className="system">
    <details>
      <summary>Λειτουργία και πόροι</summary>
      <dl>
        <Fact name="Τελευταίο σήμα">{data.heartbeat && <Stamp at={data.heartbeat} />}</Fact>
        <Fact name="Χρόνος λειτουργίας">{duration(m.uptimeSeconds)}</Fact>
        <Fact name="Φόρτος CPU · 1 λεπτό">{m.cpu}</Fact>
        <Fact name="Ελεύθερη μνήμη">{m.freeMiB} MiB</Fact>
        <Fact name="Ελεύθερος δίσκος">{m.diskMiB} MiB</Fact>
        <Fact name="Ηλικία αντιγράφου">{typeof age === "number" && age >= 0 ? duration(Math.floor(age)) : "Άγνωστη"}</Fact>
        <Fact name="Παλαιότερη έτοιμη εργασία">{duration(m.oldestSeconds)}</Fact>
        <Fact name="Κενά λειτουργίας">{m.gaps}</Fact>
      </dl>
      {m.interruptions?.map((e, i) => <p key={i}><Stamp at={e.at}/> · {e.message}</p>)}
      {m.gaps > 0 && !m.interruptions?.length && <p>Δεν υπάρχει αναλυτικό χρονολόγιο διακοπών.</p>}
    </details>
    <details>
      <summary>Σύνδεση Pro</summary>
      <dl>
        <Fact name="Τύπος σύνδεσης">{[ai.auth, ai.plan].filter(Boolean).join(" · ")}</Fact>
        <Fact name="Τελευταίος έλεγχος σύνδεσης">{ai.checkedAt && <Stamp at={ai.checkedAt} />}</Fact>
        <Fact name="Επόμενος έλεγχος">{ai.nextAt && <Stamp at={ai.nextAt} />}</Fact>
        <Fact name="Ενεργή ανάθεση AI">{m.aiActive ? "Ναι" : "Όχι"}</Fact>
        <Fact name="Παύση AI από ιδιοκτήτη">{ai.paused ? "Ναι" : "Όχι"}</Fact>
        <Fact name="Μόνη επιτρεπόμενη σύνδεση AI μέσω Pro">{ai.proOnly ? "Ναι" : "Όχι"}</Fact>
        <Fact name="Απόπειρα άλλης σύνδεσης">{ai.otherAuthAttempted === null ? "Άγνωστο" : ai.otherAuthAttempted ? "Ναι" : "Όχι"}</Fact>
      </dl>
      {ai.reasons.length > 0 && <code>{ai.reasons.join(" · ")}</code>}
    </details>
    <details>
      <summary>Ημερήσια αναφορά</summary>
      <p className="daily">{data.daily || "Δεν έχει εκδοθεί αναφορά."}</p>
    </details>
  </div>
}

function Priority({ value }: { value: number }) {
  return <label>Προτεραιότητα<select name="priority" defaultValue={value}>
    {Array.from({ length: 10 }, (_, n) => <option key={n}>{n}</option>)}
  </select></label>
}

function Commands({ control }: { control: Controls }) {
  const { data, disabled, send } = control
  const [draft, setDraft] = useState("")
  const [scenario, setScenario] = useState("brief")
  const demo = scenario === "hotel" || scenario === "hotel-full"
  const pause = data.paused ? "resume" : "pause"
  const pro = data.ai.paused ? "pro-resume" : "pro-pause"
  return <div className="commands">
    <div className="actions">
      <button disabled={disabled} onClick={() => send({ action: pause, project: "all" })}>
        {data.paused ? "Γενική επανέναρξη" : "Γενική παύση"}
      </button>
      <button disabled={disabled} onClick={() => send({ action: pro, project: "all" })}>{captions[pro]}</button>
    </div>
    <details>
      <summary>Νέο αίτημα</summary>
      {data.paused && <p className="notice">Απαιτείται άρση της γενικής παύσης για νέα υποβολή.</p>}
      {data.profile === "local-test" && <p>Στο local-test εκτελούνται τα δύο σενάρια ξενοδοχείου. Ο ελεύθερος στόχος καταγράφεται σε αναμονή.</p>}
      <form method="post" onSubmit={event => {
        event.preventDefault()
        const values = new FormData(event.currentTarget)
        const goal = String(values.get("goal")).trim()
        if (goal) send({ action: "submit", project: "all", goal,
          priority: Number(values.get("priority")), fixture: String(values.get("fixture")) })
      }}>
        <fieldset disabled={disabled || data.paused}>
          <label>Στόχος<textarea name="goal" rows={3} maxLength={4000} required={!demo} readOnly={demo}
            value={demo ? data.demoGoals[scenario] : draft} placeholder="Μόνο συνθετικά στοιχεία, χωρίς διαπιστευτήρια"
            onChange={e => {
              setDraft(e.target.value)
              e.target.setCustomValidity(e.target.value.trim() ? "" : "Γράψτε τον στόχο του έργου.")
            }} /></label>
          {demo && <p role="status">Για διαφορετικό στόχο επιλέξτε «Νέος στόχος». Το αίτημα θα περιμένει ξεχωριστή ανάθεση και λειτουργική δοκιμή.</p>}
          <div className="actions">
            <label>Σενάριο<select name="fixture" value={scenario} onChange={e => setScenario(e.target.value)}>
              <option value="brief">Νέος στόχος</option>
              <option value="hotel">Επιλογή δωματίου · σταθερό demo</option>
              <option value="hotel-full">Κρατήσεις · σταθερό demo</option>
            </select></label>
            <Priority value={5} />
            <button type="submit" className="primary">{captions.submit}</button>
          </div>
        </fieldset>
      </form>
    </details>
  </div>
}

function Project({ job, control }: { job: LiveJob; control: Controls }) {
  const { disabled, send } = control
  const project = job.id
  const actions: Action[] = ["pause", "resume", "review", "approve", "cancel"]
  return <>
    <dl>
      <Fact name="Έκδοση έργου">{job.generation}</Fact>
      <Fact name="Προτεραιότητα">{job.priority}</Fact>
      <Fact name="Προφίλ και σενάριο">{job.profile} · {job.fixture}</Fact>
      <Fact name="Χρόνος">{duration(job.seconds)}</Fact>
      <Fact name="Ανεξάρτητος έλεγχος">{job.qa}</Fact>
      <Fact name="Επόμενο βήμα">{job.next}</Fact>
      <Fact name="Εξαρτήσεις">{job.dependencies && (job.dependencies.join(" · ") || "Καμία")}</Fact>
      <Fact name="Εναλλακτικές">{job.alternatives && (job.alternatives.join(" · ") || "Καμία")}</Fact>
    </dl>
    {job.needsOwner && <p className="notice">Απαιτείται απόφαση ιδιοκτήτη.</p>}
    <div className="actions">
      {actions.filter(action => job.actions.includes(action)).map(action =>
        <button key={action} disabled={disabled} className={action === "cancel" ? "failed" : ""}
          onClick={() => send({ action, project })}>{captions[action]}</button>)}
    </div>
    {job.actions.includes("priority") && <form method="post" onSubmit={event => {
      event.preventDefault()
      send({ action: "priority", project, priority: Number(new FormData(event.currentTarget).get("priority")) })
    }}>
      <fieldset disabled={disabled} className="actions">
        <Priority value={job.priority} /><button type="submit">{captions.priority}</button>
      </fieldset>
    </form>}
  </>
}

function Evidence({ job, control }: { job: Job; control: Controls | undefined }) {
  const approved = job.status === "done" && job.receipt?.trim()
  const issue = job.status === "held" || job.status === "failed"
  const project = control?.data.jobs.find(item => item.id === job.id)
  return <>
    <div className="line"><code>{job.id}</code><span className={job.status}>{job.status === "done" ? "Ολοκληρώθηκε" : states[job.status]}</span></div>
    <h2>{job.title}</h2>
    <small>Ενημέρωση · <Stamp at={job.updatedAt} /></small>
    {(issue || job.reason) && <p className={issue ? "notice" : ""}>
      <b>{job.status === "held" ? "Αιτία παύσης" : job.status === "failed" ? "Αιτία αποτυχίας" : "Αιτιολογία"}</b>
      {job.reason || "Δεν καταγράφηκε αιτία."}
    </p>}
    <dl>
      <Fact name="Στάδιο">{job.step}</Fact>
      <div><dt>Έγκριση</dt><dd className={approved ? "done" : ""}>{approved ? "Επιβεβαιωμένη" : "Μη επιβεβαιωμένη"}</dd></div>
      <Fact name="Εκτελεστής">{job.worker || "Δεν ορίστηκε"}</Fact>
      <Fact name="Ελεγκτής">{job.reviewer || "Δεν ορίστηκε"}</Fact>
    </dl>
    {control && project && <Project key={job.id + "/" + control.data.version} job={project} control={control} />}
    <div className="receipt">Αποδεικτικό παράδοσης
      {job.receipt?.trim() ? <code>{job.receipt}</code> : <strong>Δεν υπάρχει αποδεικτικό.</strong>}
      {approved && control && !control.disabled &&
        <a download href={"/api/delivery/" + encodeURIComponent(job.id)}>Λήψη ιδιωτικής παράδοσης</a>}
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

function Jobs({ jobs, control }: { jobs: Job[]; control: Controls | undefined }) {
  const [filter, setFilter] = useState("all")
  const [query, setQuery] = useState("")
  const [selected, setSelected] = useState("")
  const detail = useRef<HTMLElement>(null)
  const current = useRef<HTMLButtonElement>(null)
  const needle = fold(query)
  const matched = jobs.filter(job => fold([job.id, job.title, job.worker, job.reviewer].join(" ")).includes(needle))
  const groups = Object.entries(states).map(([id, name]) => ({ id, name, rows: matched.filter(job => job.status === id) }))
  const filters = [{ id: "all", name: "Όλες", rows: groups.flatMap(group => group.rows) }, ...groups]
  if (control) {
    const owner = new Set(control.data.jobs.filter(item => item.needsOwner).map(item => item.id))
    filters.push({ id: "owner", name: "Για εμένα", rows: matched.filter(item => owner.has(item.id)) })
  }
  const visible = filters.find(group => group.id === filter)?.rows ?? []
  const job = visible.find(item => item.id === selected) ?? visible[0]
  if (!jobs.length) return <p className="empty">Η ουρά είναι κενή.</p>
  return <>
    <div className={control ? "counts live" : "counts"} role="group" aria-label="Φίλτρο κατάστασης">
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
        <Evidence job={job} control={control} />
        <button className="back" onClick={() => current.current?.focus()}>↑ Επιστροφή στη λίστα</button>
      </article> : <p className="empty">Δεν βρέθηκε εργασία. Άλλαξε το φίλτρο ή την αναζήτηση.</p>}
    </div>
  </>
}

function Specialties({ rows }: { rows: Specialty[] }) {
  return <section aria-label="Ειδικότητες νέων έργων" className="catalog">
    <p>Ο GM επιλέγει ομάδα ανά έργο. Η επιλογή, οι εκτελέσεις και οι εγκρίσεις φαίνονται στο γραφείο του Manager.</p>
    {rows.map(s => <div key={s.id} className="role">
      <b>{s.name}</b><span>Τεχνικό ID {s.id}</span>
      <div><strong className={s.available ? "done" : "held"}>{s.available ? "Διαθέσιμη" : "Ανενεργή"}</strong>
        {!s.inRoute && <small> · Εκτός διαδικασίας Α/Ζ</small>}</div>
    </div>)}
  </section>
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

type Page =
  | { kind: "loading" | "login" | "error" }
  | { kind: "copy"; data: Snapshot }
  | { kind: "live"; data: Live }

async function request(path: string, body?: object) {
  return fetch(new URL("/api/" + path, location.origin), {
    cache: "no-store", credentials: "same-origin", mode: "same-origin", redirect: "error",
    signal: AbortSignal.timeout(15000),
    ...(body && { method: "POST", headers: { "Content-Type": "application/json", "X-Bcoders": "owner" },
      body: JSON.stringify(body) }),
  })
}

async function readPage(): Promise<Page> {
  const copy = document.getElementById("snapshot")
  if (copy || location.protocol === "file:") {
    const data: Snapshot = JSON.parse(copy?.textContent || "null")
    if (validSnapshot(data)) return { kind: "copy", data }
    throw new Error("snapshot")
  }
  const response = await request("state")
  if (response.status === 401) return { kind: "login" }
  if (response.ok) {
    const data: Live = await response.json()
    if (validLive(data)) return { kind: "live", data }
  }
  throw new Error("state")
}

function useOwner() {
  const [page, setPage] = useState<Page>({ kind: "loading" })
  const [message, setMessage] = useState("")
  const [locked, setLocked] = useState(false)
  const [busy, setBusy] = useState(false)
  const [submitted, setSubmitted] = useState(0)
  const pending = useRef(false)
  const [offline, setOffline] = useState(false)
  const invalid = "Δεν ήταν δυνατή η ανάγνωση της κατάστασης. Ελέγξτε την υπηρεσία ή το αρχείο."
  useEffect(() => {
    let active = true
    setOffline(!!document.getElementById("snapshot") || location.protocol === "file:")
    readPage().then(data => { if (active) setPage(data) }).catch(() => {
      if (active) { setPage({ kind: "error" }); setMessage(invalid) }
    })
    return () => { active = false }
  }, [])

  async function perform(task?: Command | { key: string }) {
    if (pending.current || offline) return
    const command = task && "action" in task ? task : null
    if (command) {
      if (page.kind !== "live" || locked) return
      const { action, project, priority, goal } = command
      const target = project === "all" ? "Σύνολο έργων" : project
      const details = [goal || target, command.fixture, priority === undefined ? "" : `Προτεραιότητα ${priority}`]
      if (!window.confirm([`Επιβεβαίωση · ${captions[action]}`, ...details, `Έκδοση ${page.data.version}`].filter(Boolean).join("\n"))) return
    }
    pending.current = true
    setBusy(true)
    setMessage("")
    let accepted = false
    try {
      if (task && "key" in task) {
        const result = await request("login", task)
        if (!result.ok) {
          setMessage("Η σύνδεση απορρίφθηκε. Ελέγξτε το κλειδί ιδιοκτήτη.")
          return
        }
      } else if (command && page.kind === "live") {
        const result = await request("command", { ...command, requestId: crypto.randomUUID(), version: page.data.version })
        if (result.status === 401) {
          setPage({ kind: "login" })
          setMessage("Η σύνδεση έληξε. Συνδεθείτε ξανά και ελέγξτε την κατάσταση.")
          return
        }
        if (result.status === 409) {
          setLocked(true)
          setMessage("Η έκδοση άλλαξε ή η εντολή έχει ήδη καταγραφεί. Ανανεώστε και ελέγξτε την κατάσταση πριν συνεχίσετε.")
          return
        }
        if (result.status !== 200) {
          const error = await result.json().catch(() => null)
          setLocked(true)
          setMessage(typeof error?.error === "string" ? error.error : "Η εντολή δεν επιβεβαιώθηκε. Απαιτείται ανανέωση.")
          return
        }
        accepted = true
        if (command.action === "submit") setSubmitted(n => n + 1)
      }
      const fresh = await readPage()
      setPage(fresh)
      setLocked(false)
      if (accepted) setMessage("Η υπηρεσία δέχτηκε την εντολή.")
    } catch {
      if (command) {
        setLocked(true)
        setMessage(accepted ? "Η εντολή έγινε δεκτή, αλλά η ανανέωση απέτυχε." :
          "Άγνωστη έκβαση. Ανανεώστε και ελέγξτε το ιστορικό πριν από άλλη εντολή.")
      } else {
        setPage({ kind: "error" })
        setMessage(invalid)
      }
    } finally {
      pending.current = false
      setBusy(false)
    }
  }
  const control = page.kind === "live" ? { data: page.data, send: perform, disabled: busy || locked } : undefined
  return { page, control, perform, busy, message, locked, submitted, offline }
}

function Freshness({ data }: { data: Live }) {
  const [old, setOld] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setOld(true), 60000)
    return () => clearTimeout(timer)
  }, [])
  const last = data.ai.checkedAt
  if (old) return <p role="status" className="notice">Η προβολή είναι παλαιότερη από ένα λεπτό. Ανανεώστε για τρέχουσες μετρήσεις.</p>
  if (last && Date.parse(data.generatedAt) - Date.parse(last) > 60000) {
    return <p className="notice">Χρειάζεται νέος έλεγχος σύνδεσης Pro.</p>
  }
  return null
}

export default function Studio() {
  const { page, control, perform, busy, message, locked, submitted, offline } = useOwner()
  const [view, setView] = useState<"jobs" | "specialties" | "history">("jobs")
  const data = "data" in page ? page.data : null
  const live = control?.data
  const status = useRef<HTMLDivElement>(null)
  useEffect(() => { if (message) status.current?.scrollIntoView({ block: "nearest" }) }, [message])
  return <div className="studio" lang="el">
    <style>{styles}</style>
    <header><div className="wrap">
      <div className="brand">
        <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
          <path fill="currentColor" d="M1 1h19a6 6 0 0 1 0 12H1l6-6zm0 16h22a6 6 0 0 1 0 12H1l6-6z" />
        </svg>Bcoders
      </div>
      {data && <nav aria-label="Προβολές">
        <button aria-pressed={view === "jobs"} onClick={() => setView("jobs")}>Εργασίες</button>
        {data.specialties && <button aria-pressed={view === "specialties"} onClick={() => setView("specialties")}>Ειδικότητες ({data.specialties.length})</button>}
        <button aria-pressed={view === "history"} onClick={() => setView("history")}>Ιστορικοί ρόλοι ({data.roles.length})</button>
      </nav>}
      <span className="private">{live ? (live.profile === "local-test" ? "local-test · Προσομοίωση AI" : "local-pro")
        : offline ? "Ιδιωτικό αντίγραφο" : "Ιδιωτική πρόσβαση"}</span>
    </div></header>
    <main className="wrap">
      <div className="line intro">
        <h1>{page.kind === "login" ? "Σύνδεση ιδιοκτήτη" : view === "history" ? "Ιστορικό ρόλων" :
          view === "specialties" ? "Ειδικότητες νέων έργων" : "Εποπτεία εργασιών"}</h1>
        {data && <small>{live ? `Έκδοση ${live.version}` : "Στιγμιότυπο"} · <Stamp at={data.generatedAt} /> · Ώρα Ελλάδας</small>}
        {(live || (page.kind === "error" && !offline)) &&
          <button disabled={busy} onClick={() => perform()}>Ανανέωση</button>}
      </div>
      <div ref={status} aria-live="polite" aria-atomic="true" className={locked || page.kind === "error" ? "notice" : "feedback"}>
        {busy || page.kind === "loading" ? "Αναμονή…" : message}
      </div>
      {page.kind === "login" && <form method="post" className="login" onSubmit={event => {
        event.preventDefault()
        const input = event.currentTarget.querySelector("input")
        if (input) { perform({ key: input.value }); input.value = "" }
      }}>
        <label>Κλειδί ιδιοκτήτη<input type="password" autoComplete="off" disabled={busy} required /></label>
        <button className="primary" type="submit" disabled={busy}>Σύνδεση</button>
      </form>}
      {live && <Freshness key={live.generatedAt} data={live} />}
      {data && (view === "history" ? <Roles roles={data.roles} /> : view === "specialties" ?
        (data.specialties ? <Specialties rows={data.specialties} /> : <p>Δεν υπάρχουν στοιχεία ειδικοτήτων.</p>) : <>
        <Overview data={data} live={live} />
        {control && <><System data={control.data} /><Commands key={submitted} control={control} /></>}
        <Jobs jobs={data.jobs} control={control} />
      </>)}
      <footer>{offline ? "Τοπική προβολή μόνο για ανάγνωση." : "Ιδιωτική διαχείριση."} Τα στοιχεία δεν ανανεώνονται αυτόματα.</footer>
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
.studio .counts{grid-template-columns:repeat(7,1fr);padding:.375rem;gap:.25rem}
.studio .counts.live{grid-template-columns:repeat(8,1fr)}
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
.studio .rows b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}
.studio article,.studio .empty,.studio .catalog{padding:var(--gap);align-content:start}
.studio article{scroll-margin:1rem}
.studio .notice,.studio .feedback:not(:empty){background:#fff4e5;color:#793008;border-left:3px solid #bd570f;padding:.75rem 1rem;margin:0 0 1rem}
.studio .feedback:not(:empty){background:var(--light);color:var(--ink);border-color:var(--teal)}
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
.studio .login{max-width:28rem;margin:1rem 0;padding:1.5rem;background:white;border-radius:.625rem;border:1px solid var(--rule)}
.studio .login button{margin-top:.75rem;width:100%}
.studio .system,.studio .commands,.studio .actions{display:flex;align-items:flex-start;flex-wrap:wrap;gap:.75rem;margin-bottom:1rem}
.studio .system details{flex:1}
.studio .system details[open]{flex-basis:100%}
.studio details,.studio :is(.actions,.intro,.login) button{background:white;border:1px solid #738582;border-radius:.375rem}
.studio details{border-color:var(--rule)}
.studio summary{cursor:pointer;color:var(--teal);font-weight:600;min-height:44px;padding:.625rem .875rem}
.studio summary::marker{font-size:.875rem}
.studio details[open]{padding:0 1rem 1rem}
.studio details[open] summary{margin:0 -1rem}
.studio details dl{margin:0}
.studio .daily{white-space:pre-wrap}
.studio .commands{justify-content:space-between}
.studio .commands details{background:var(--teal)}
.studio .commands summary{color:white}
.studio .commands details[open]{width:100%;background:white}
.studio .commands details[open] summary{color:var(--teal)}
.studio .actions{align-items:flex-end;gap:.5rem}
.studio .commands .actions{margin-bottom:0}
.studio .actions:empty{display:none}
.studio .actions select{margin-bottom:0}
.studio fieldset{margin-left:0;margin-right:0;padding:0;border:0}
.studio textarea{width:100%;font:inherit;min-height:5rem;resize:vertical;display:block;margin:.375rem 0 .75rem;padding:.625rem;color:var(--ink);border:1px solid #738582;border-radius:.375rem}
.studio button.primary{background:var(--teal);color:white}
.studio :is(.actions,.intro,.login) button:hover,.studio summary:hover{text-decoration:underline;text-underline-offset:.25rem}
.studio article .notice{margin-top:1rem}
.studio button:disabled{opacity:.6;cursor:wait}
.studio a{color:var(--teal);font-size:1rem;font-weight:600;display:inline-flex;align-items:center;min-height:2.75rem}
.studio footer{padding:.5rem 0 2.5rem}
@media(max-width:68rem){
  .studio .counts,.studio .counts.live{grid-template-columns:repeat(4,1fr)}
}
@media(max-width:50rem){
  .studio nav{margin-left:0}
  .studio .work{grid-template-columns:1fr}
  .studio .queue{border-right:none;border-bottom:1px solid var(--rule)}
  .studio .rows{max-height:13rem}
  .studio .overview>div{padding:0 .875rem}
  .studio .role{grid-template-columns:1fr;gap:.125rem}
}
@media(max-width:40rem){
  .studio header .wrap{padding-top:.75rem;gap:.25rem}
  .studio nav{width:100%;order:1}
  .studio nav button{min-height:3rem;padding:.5rem}
  .studio .private{font-size:.75rem}
  .studio .system{gap:.375rem}
  .studio .system details{flex-basis:100%}
  .studio .commands .actions{width:100%}
  .studio .commands .actions button,.studio .commands details{flex:1}
  .studio .actions label{flex-basis:100%}
  .studio .overview{grid-template-columns:1fr;padding:.375rem 1rem}
  .studio .overview>div{padding:.625rem 0;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:.125rem .5rem}
  .studio .overview>div+div{border-left:0;border-top:1px solid var(--rule)}
  .studio .overview small{width:100%}
  .studio .counts button{padding:.375rem .125rem;font-size:.8125rem}
  .studio .counts strong{font-size:1.25rem}
  .studio .search,.studio .rows button{padding:.75rem 1rem}
  .studio .catalog label{flex-basis:100%}
}
@media(max-width:27rem){
  .studio .counts,.studio .counts.live{grid-template-columns:repeat(3,1fr)}
  .studio .system dl{grid-template-columns:1fr}
}
`
