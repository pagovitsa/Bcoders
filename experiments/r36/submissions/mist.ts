type PickSide = 'A' | 'B'
type Seat = 'ux' | 'qa' | 'art' | 'ops'
type Vote = { seat: Seat; rev: number; pick: PickSide }

export function decide(x: Record<string, unknown>): string {
  const latest = new Map<Seat, { rev: number; pick: PickSide | null }>()
  for (const { seat, rev, pick } of x.votes as Vote[]) {
    const previous = latest.get(seat)
    if (!previous || rev > previous.rev) {
      latest.set(seat, { rev, pick })
    } else if (rev === previous.rev && pick !== previous.pick) {
      // Only a newer revision can settle a dispute.
      latest.set(seat, { rev, pick: null })
    }
  }

  let a = 0
  let b = 0
  for (const { pick } of latest.values()) {
    if (pick === 'A') a++
    if (pick === 'B') b++
  }

  const qa = latest.get('qa')
  let result: string
  if (latest.size < 3 || !qa) result = 'WAIT'
  else if (a + b < latest.size) result = 'CONFLICT'
  else if (a !== b) result = a > b ? 'A' : 'B'
  else if (qa.pick && qa.pick === x.baseline) result = qa.pick
  else result = 'TIE'

  return x.explain === true ? `${result}|${a},${b}` : result
}
