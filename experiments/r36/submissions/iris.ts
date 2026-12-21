export function decide(x: Record<string, unknown>): string {
  type Vote = { seat: 'ux' | 'qa' | 'art' | 'ops', rev: number, pick: 'A' | 'B' }
  const latest = new Map<Vote['seat'], { rev: number, pick: Vote['pick'] | 'CONFLICT' }>()
  for (const { seat, rev, pick } of x.votes as Vote[]) {
    const previous = latest.get(seat)
    if (!previous || rev > previous.rev) {
      latest.set(seat, { rev, pick })
    } else if (rev === previous.rev && pick !== previous.pick) {
      latest.set(seat, { rev, pick: 'CONFLICT' })
    }
  }

  let a = 0
  let b = 0
  let disputed = false
  for (const { pick } of latest.values()) {
    if (pick === 'A') a++
    else if (pick === 'B') b++
    else disputed = true
  }

  let result: string
  if (disputed) result = 'CONFLICT'
  else if (latest.size < 3 || !latest.has('qa')) result = 'WAIT'
  else if (a !== b) result = a > b ? 'A' : 'B'
  else result = x.baseline === 'A' || x.baseline === 'B' ? x.baseline : 'TIE'

  return x.explain === true ? `${result}|${a},${b}` : result
}
