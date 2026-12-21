import { failure, requireSafe } from './policy.mjs'

// Keep the classifications from protocol.mjs. Its readTurn is specific to TSX output.
function classify(message) {
  const text = typeof message === 'string' ? message : ''
  if (/authenticat|401|unauthorized|sign in|login|keyring|credentials?|token expired/i.test(text)) return 'AUTH_REQUIRED'
  if (/credit|billing|reload/i.test(text)) return 'CREDIT_HOLD'
  if (/quota|usage limit|rate.limit|429/i.test(text)) return 'QUOTA_HOLD'
  if (/context|too many tokens/i.test(text)) return 'CONTEXT_HOLD'
  if (/approval|permission request/i.test(text)) return 'APPROVAL_HOLD'
  if (/network|connect|timeout|timed out|dns|transport|offline/i.test(text)) return 'NETWORK_HOLD'
  return 'INVALID_OUTPUT'
}

export async function readOfficeTurn({ next, end }, prompt, record) {
  end(prompt)
  let state = 'thread', last
  try {
    for (let i = 0; i < 48; i++) {
      const event = await next()
      if (event === null) {
        requireSafe(state === 'done' && last, 'INVALID_OUTPUT')
        return last
      }
      if (event.type === 'turn.failed' || event.type === 'error') {
        throw new Error(classify(event.error?.message ?? event.message))
      }
      if (state === 'thread' && event.type === 'thread.started') {
        requireSafe(typeof event.thread_id === 'string'
          && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(event.thread_id), 'INVALID_OUTPUT')
        record.thread = event.thread_id
        record.phase = 'thread'
        state = 'start'
      } else if (state === 'start' && event.type === 'turn.started') {
        record.phase = 'turn'
        state = 'turn'
      } else if (state === 'turn' && ['item.started', 'item.completed', 'item.updated'].includes(event.type)) {
        const item = event.item
        requireSafe(['agent_message', 'reasoning'].includes(item?.type), 'APPROVAL_HOLD')
        if (item.type === 'agent_message' && event.type === 'item.completed') {
          record.phase = 'message'
          last = item.text
        }
      } else if (state === 'turn' && event.type === 'turn.completed') {
        const counters = ['input_tokens', 'cached_input_tokens', 'output_tokens', 'reasoning_output_tokens']
        const usage = Object.fromEntries(counters.map(k => [k, event.usage?.[k] ?? null]))
        requireSafe(Object.values(usage).every(n => n === null || (Number.isSafeInteger(n) && n >= 0)), 'INVALID_OUTPUT')
        record.usage = usage
        record.phase = 'completed'
        state = 'done'
      } else throw new Error('INVALID_OUTPUT')
    }
    throw new Error('INVALID_OUTPUT')
  } catch (e) {
    throw new Error(failure(e, 'INVALID_OUTPUT'))
  }
}
