export function decide(x: Record<string, unknown>): string {
  type Vote = { seat: 'ux' | 'qa' | 'art' | 'ops'; rev: number; pick: 'A' | 'B' }
  const latest = new Map<Vote['seat'], { rev: number; pick: Vote['pick'] | 'CONFLICT' }>()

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
  let conflict = false
  for (const { pick } of latest.values()) {
    if (pick === 'A') a++
    else if (pick === 'B') b++
    else conflict = true
  }

  const qa = latest.get('qa')?.pick
  let result: string
  if (conflict) result = 'CONFLICT'
  else if (!qa || a + b < 3) result = 'WAIT'
  else if (a !== b) result = a > b ? 'A' : 'B'
  else result = qa === x.baseline ? qa : 'TIE'

  return x.explain ? `${result}|${a},${b}` : result
}
