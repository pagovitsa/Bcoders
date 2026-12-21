import {file, one, revision, tx} from './db.mjs'
import {manager, policy, reviewValid} from './policy.mjs'
import {hash} from './rpc.mjs'

const source = 'runtime/learn.mjs + runtime/policy.mjs'
const slot = hash(['learn.mjs','policy.mjs','policy.toml'].map(p=>file(p).replaceAll('\r','')).join('\n'))
const hypothesis = 'Η πρώτη ψήφος ανά κριτή αρκεί σε μικτό ιστορικό εκδόσεων.'

// A temporary plan for one local exercise. It grants no permissions and launches no workers.
export function staffing(fixture) {
  const plan = manager(hypothesis, fixture, 'local-test')
  const {structure, lead, specialists} = plan
  const reviewers = plan.tasks.filter(t=>plan.approval.includes(t.actor)).map(t=>t.role)
  return {fixture, structure, lead, specialists, reviewers, until:'checkpoint', ai:0, local:1}
}

// Aggregate attempts and independent reviews separately so a second vote never doubles duration.
export async function roleMetrics(c) {
  return (await c.query(`
    WITH sample AS (
      SELECT * FROM tasks WHERE state IN ('accepted','failed')
      ORDER BY created DESC,id LIMIT 256
    ), spent AS (
      SELECT task, sum(seconds) AS duration, sum(slots*seconds) AS resource
      FROM attempts JOIN sample ON sample.id=task GROUP BY task
    )
    SELECT t.role_id, t.role_version, t.skill, b.profile, b.fixture, count(*)::int AS sample,
      count(*) FILTER (WHERE t.state='accepted' AND t.attempts=1 AND t.generation=1 AND r.passed IS NOT FALSE)::int AS first_pass,
      count(*) FILTER (WHERE t.generation>1)::int AS corrections,
      sum(greatest(t.attempts-1,0))::int AS retries,
      count(*) FILTER (WHERE t.state='failed')::int AS failed,
      sum(a.duration)::float8 AS seconds, sum(a.resource)::float8 AS slot_seconds,
      count(r.passed)::int AS reviewed,
      avg(r.passed::int)::float8 AS independent_score,
      count(*) FILTER (WHERE r.passed=false AND t.state='accepted')::int AS later_rejections,
      count(*) FILTER (WHERE r.passed=false AND t.step='quality' AND t.state='accepted')::int AS verification_escapes
    FROM sample t JOIN briefs b USING(project,version)
    LEFT JOIN spent a ON a.task=t.id
    LEFT JOIN LATERAL (
      SELECT bool_and(v.passed) AS passed FROM tasks build JOIN reviews v ON v.artifact=build.id
      WHERE t.step IN ('produce','build','quality') AND build.step='build'
        AND (build.project,build.version,build.generation)=(t.project,t.version,t.generation)
        AND v.reviewer<>t.actor
    ) r ON true
    GROUP BY t.role_id,t.role_version,t.skill,b.profile,b.fixture
    ORDER BY failed DESC, later_rejections DESC, t.role_id,t.role_version,t.skill,b.profile,b.fixture`)).rows
}

// Both arms must pass the same installed release check. The candidate only reduces the input.
function trial(fixture) {
  const start = performance.now()
  const job = {project:fixture, version:1, generation:2}
  const build = {digest:hash(fixture), task:'current-build'}
  const vote = actor=>({...job, actor, reviewer:actor, digest:build.digest, artifact:build.task,
    passed:true, evidence:{checks:1}})
  const qa = vote('qa'), review = vote('review')
  const old = fixture==='hotel' ? {...qa,generation:1} : {...review,project:'hotel'}
  const cases = [
    ['valid',true,[qa,review]],
    ['missing',false,[review]],
    ['wrong-digest',false,[qa,{...review,digest:'other'}]],
    ['denied',false,[{...qa,passed:false},review]],
    ['wrong-scope',false,[old,fixture==='hotel'?review:qa]],
    ['history',true,[old,qa,review]],
  ]
  const rows = cases.map(([name,expected,votes])=>{
    const first = votes.filter((v,i)=>votes.findIndex(w=>w.reviewer===v.reviewer)===i)
    return {name, expected, baseline:reviewValid(job,build,votes), candidate:reviewValid(job,build,first)}
  })
  return {staff:staffing(fixture), rows, elapsedMs:performance.now()-start}
}

async function maintenance(c, day, week) {
  const daily = await one(c,`INSERT INTO cycles(kind,slot,completed,info)
    SELECT 'learn.day',$1,clock_timestamp(),jsonb_build_object('policy','verified','expired',
      (SELECT count(*) FROM knowledge k WHERE revisit<=now()
       AND NOT EXISTS (SELECT FROM knowledge n WHERE n.replaces=k.id)))
    WHERE NOT EXISTS (SELECT FROM cycles WHERE kind='learn.day' AND slot=$1)
    ON CONFLICT DO NOTHING RETURNING slot`,[day])
  if (await one(c,"SELECT 1 FROM cycles WHERE kind='learn.week' AND slot=$1",[week])) return !!daily
  const metrics = await roleMetrics(c)
  const priority = metrics.find(m=>m.failed||m.later_rejections)
  const opportunity = priority ? {role:priority.role_id, version:priority.role_version, fixture:priority.fixture}
    : {role:49, version:1, topic:hypothesis}
  await c.query("INSERT INTO cycles(kind,slot,completed,info) VALUES ('learn.week',$1,clock_timestamp(),$2)",
    [week,{revision,metrics,opportunity}])
  return true
}

export async function learn() {
  return tx(async c=>{
    await c.query("SET LOCAL statement_timeout='500ms'")
    const control = await one(c,`SELECT paused,active_ai,
      to_char(now() AT TIME ZONE 'Europe/Athens','YYYY-MM-DD') AS day,
      to_char(now() AT TIME ZONE 'Europe/Athens','IYYY-IW') AS week
      FROM control FOR UPDATE SKIP LOCKED`)
    if (!control) return 'busy'
    if (control.paused) return 'paused'
    if (control.active_ai || await one(c,"SELECT 1 FROM runs WHERE status IN ('queued','running') AND NOT paused LIMIT 1"))
      return 'busy'
    policy()
    const maintained = await maintenance(c,control.day,control.week)
    const cycle = await one(c,"SELECT info,completed FROM cycles WHERE kind='learn.role' AND slot=$1",[slot])
    if (cycle?.completed) return maintained?'maintenance':'idle'
    if (!cycle) {
      const progress = {hypothesis, revision, scope:'synthetic', budget:{samples:12, ai:0, elapsedMsPerTrial:50},
        falsifier:'Μία διαφορετική ή εσφαλμένη απόφαση αρκεί.', first:trial('hotel')}
      await c.query("INSERT INTO cycles(kind,slot,info) VALUES ('learn.role',$1,$2)",[slot,progress])
      return 'checkpoint'
    }

    const transfer = trial('hotel-full')
    const stages = [cycle.info.first,transfer]
    const rows = stages.flatMap(s=>s.rows)
    const baseline = rows.filter(r=>r.baseline===r.expected).length
    const candidate = rows.filter(r=>r.candidate===r.expected).length
    const invalid = baseline!==12 || stages.some(s=>s.elapsedMs>50)
    const verdict = invalid?'inconclusive':candidate<baseline?'reject':'review'
    const result = {...cycle.info, transfer, slot, baseline, candidate, verdict}
    const action = {inconclusive:'Ανεπαρκές τεκμήριο', reject:'Απόρριψη', review:'Πρόταση για ανεξάρτητο έλεγχο'}[verdict]
    const claim = action+' για την πρώτη ψήφο ανά κριτή. Ενεργός κανόνας '+baseline+'/12, υποψήφιος '+candidate+'/12.'
    const entry = await one(c,`INSERT INTO knowledge(domain,source,version,claim,evidence,objection,rollback,revisit,replaces)
      VALUES ('experiment',$1,$2,$3,$4,$5,$6,now()+interval '30 days',
        (SELECT id FROM knowledge WHERE source=$1 AND domain='experiment' ORDER BY id DESC LIMIT 1))
      RETURNING id`,[source,revision,claim,result,
        'Το μικτό ιστορικό είναι συνθετικό. Η τρέχουσα ουρά επιλέγει ήδη ανά παραδοτέο.',
        'Νέα τυφλή δοκιμή με διαφορετική σειρά ψήφων και ενεργό έλεγχο έκδοσης.'])
    await c.query(`UPDATE cycles SET completed=clock_timestamp(), info=$2
      WHERE kind='learn.role' AND slot=$1`,[slot,{...result,knowledge:entry.id}])
    return 'complete'
  })
}
