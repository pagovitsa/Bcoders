type Seat = 'ux' | 'qa' | 'art' | 'ops'
type PickSide = 'A' | 'B'
type Vote = { seat: Seat; rev: number; pick: PickSide }

export function decide(x: Record<string, unknown>): string {
  const latest = new Map<Seat, { rev: number; pick: PickSide | 'CONFLICT' }>()
  for (const { seat, rev, pick } of x.votes as Vote[]) {
    const current = latest.get(seat)
    if (!current || rev > current.rev) {
      latest.set(seat, { rev, pick })
    } else if (rev === current.rev && pick !== current.pick) {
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

  const qa = latest.get('qa')
  let result: string
  if (disputed) result = 'CONFLICT'
  else if (!qa || a + b < 3) result = 'WAIT'
  else if (a !== b) result = a > b ? 'A' : 'B'
  else result = qa.pick === x.baseline ? qa.pick : 'TIE'

  return x.explain === true ? `${result}|${a},${b}` : result
}
