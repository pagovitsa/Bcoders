import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { pathToFileURL } from 'node:url'

const project = process.env.PROJECT
assert.ok(['repair', 'library'].includes(project), 'Expected PROJECT=repair or PROJECT=library')
const { initial, apply } = await import(pathToFileURL(resolve('lib/domain.ts')).href)

function frozen(value) {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) frozen(child)
    Object.freeze(value)
  }
  return value
}

function step(state, action, expected) {
  const next = apply(frozen(state), action)
  assert.notStrictEqual(next, state)
  assert.deepStrictEqual(next, expected)
  return next
}

function reject(state, ...actions) {
  for (const action of actions) {
    const before = structuredClone(state)
    assert.throws(() => apply(state, action), Error, JSON.stringify(action))
    assert.deepStrictEqual(state, before)
  }
}

if (project === 'repair') {
  const add = { type: 'add', device: '  Οθόνη ', tech: '\tΛένα  ' }
  const job = { id: 1, device: 'Οθόνη', tech: 'Λένα', status: 'open' }
  const start = { type: 'start', id: 1 }
  const finish = { type: 'finish', id: 1 }

  test('repair rejects missing jobs, blank fields and invalid transitions', () => {
    const empty = initial()
    assert.deepStrictEqual(empty, { jobs: [], parts: 2 })
    reject(empty, start, finish, { ...add, device: '  ' }, { ...add, tech: '\n' })
    const open = step(empty, add, { jobs: [job], parts: 2 })
    reject(open, finish, { ...start, id: 0 }, { ...finish, id: 99 })
    const working = step(open, start, { jobs: [{ ...job, status: 'working' }], parts: 2 })
    reject(working, start)
    const done = step(working, finish, { jobs: [{ ...job, status: 'done' }], parts: 1 })
    reject(done, start, finish)
    assert.deepStrictEqual(initial(), { jobs: [], parts: 2 })
  })

  test('repair charges one part per completion, including out-of-order work', () => {
    let state = initial()
    let jobs = []
    for (const id of [1, 2, 3]) {
      const device = 'Device ' + id
      jobs = [...jobs, { ...job, id, device }]
      state = step(state, { ...add, device }, { jobs, parts: 2 })
    }
    for (const id of [2, 3, 1]) {
      jobs = jobs.map(item => item.id === id ? { ...item, status: 'working' } : item)
      state = step(state, { ...start, id }, { jobs, parts: 2 })
    }
    for (const id of [3, 1]) {
      jobs = jobs.map(item => item.id === id ? { ...item, status: 'done' } : item)
      state = step(state, { ...finish, id }, { jobs, parts: id === 3 ? 1 : 0 })
    }
    reject(state, { ...finish, id: 2 })
  })
} else {
  const add = { type: 'add', title: '  Η Οδύσσεια\t' }
  const book = { id: 1, title: 'Η Οδύσσεια', borrower: null, queue: [] }
  const loan = { type: 'loan', id: 1, member: '  Εύα ' }
  const reserve = { type: 'reserve', id: 1, member: ' Νίκος ' }
  const back = { type: 'return', id: 1 }

  test('library enforces loan state and member uniqueness after trimming', () => {
    const empty = initial()
    assert.deepStrictEqual(empty, { books: [] })
    reject(empty, loan, reserve, back, { ...add, title: ' \t' })
    const free = step(empty, add, { books: [book] })
    reject(free, reserve, back, { ...loan, member: ' ' }, { ...loan, id: 0 })
    const borrowed = step(free, loan, { books: [{ ...book, borrower: 'Εύα' }] })
    reject(borrowed, { ...loan, member: 'Άννα' }, { ...reserve, member: 'Εύα' },
      { ...reserve, member: '\n' }, { ...back, id: 2 })
    const queued = step(borrowed, reserve,
      { books: [{ ...book, borrower: 'Εύα', queue: ['Νίκος'] }] })
    reject(queued, { ...reserve, member: 'Νίκος' }, { ...reserve, member: 'ΝΙΚΟΣ' }, { ...reserve, member: 'ευα' })
    assert.deepStrictEqual(initial(), { books: [] })
  })

  test('library hands the second book to the FIFO head and drains its queue', () => {
    const first = step(initial(), add, { books: [book] })
    const second = { ...book, title: 'Iliad', id: 2 }
    let state = step(first, { ...add, title: second.title }, { books: [book, second] })
    function move(action, borrower, queue) {
      state = step(state, { ...action, id: 2 }, { books: [book, { ...second, borrower, queue }] })
    }
    move(loan, 'Εύα', [])
    move(reserve, 'Εύα', ['Νίκος'])
    move({ ...reserve, member: 'Άννα' }, 'Εύα', ['Νίκος', 'Άννα'])
    move(back, 'Νίκος', ['Άννα'])
    move(back, 'Άννα', [])
    move(back, null, [])
    reject(state, { ...back, id: 2 })
  })
}

test('reject gaps, duplicate identifiers and changing action properties', () => {
  const repair = project === 'repair'
  const add = repair ? {type:'add',device:'D',tech:'T'} : {type:'add',title:'A'}
  const key = repair ? 'jobs' : 'books'
  const state = apply(initial(), add)
  for (const id of [1,3]) {
    const row = state[key][0]
    assert.throws(() => apply({...state,[key]:[row,{...row,id}]}, add))
  }
  let reads = 0
  assert.throws(() => apply(state,{...add,get type(){ reads++; return 'add' }}))
  assert.equal(reads,0)
})

test('invalid stock and empty normalized identities cannot change state', () => {
  if (project === 'repair') {
    const working = apply(apply(initial(),{type:'add',device:'D',tech:'T'}),{type:'start',id:1})
    for (const parts of [NaN,Infinity,1.5,-1])
      assert.throws(() => apply({...working,parts},{type:'finish',id:1}))
  } else {
    const state = apply(initial(),{type:'add',title:'A'})
    assert.throws(() => apply(state,{type:'loan',id:1,member:'\u0301'}))
  }
})
