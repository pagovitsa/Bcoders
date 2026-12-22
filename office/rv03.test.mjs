import test from 'node:test'
import assert from 'node:assert/strict'
import { contractFor } from './pro/office.mjs'

const uuid = '3ab7c6fe-03ab-47b6-9aa4-521060a7064b'
const manager = contractFor({
  office: 'manager', action: 'exec', kind: 'project', expected: 8,
  project: 'office-' + uuid, attempt: uuid, goal: '{"message":"Counter"}',
})
const plan = checks => manager.proposal(JSON.stringify({
  intent: 'create', reply: 'OK', title: 'Counter', brief: 'Remember counter', roles: [], checks,
}))
const add = {id: 'add', action: 'click', value: ''}
const one = {id: 'count', action: 'text', value: '1'}
const visible = {id: 'count', action: 'visible', value: ''}

for (const action of ['reload', 'second-tab']) {
  test('RV-03 · ' + action + ' requires reading the saved result before another write', () => {
    const start = [add, one, {id: 'add', action, value: ''}]
    plan([...start, one, add, {...one, value: '2'}])
    plan([...start, visible, one])
    for (const tail of [[add, one], [visible, {...add, action: 'keyboard'}, one],
      [{...add, action: 'fill', value: '1'}, one], [{...one, id: 'other'}],
      [{...one, value: '0'}], [visible]]) {
      assert.throws(() => plan([...start, ...tail]), /INVALID_OUTPUT/)
    }
  })
}
