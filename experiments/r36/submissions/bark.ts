type Vote = { seat: 'ux' | 'qa' | 'art' | 'ops', rev: number, pick: 'A' | 'B' }

export function decide(x: Record<string, unknown>): string {
  const latest = new Map<Vote['seat'], { rev: number, picks: Set<Vote['pick']> }>()
  for (const { seat, rev, pick } of x.votes as Vote[]) {
    const ballot = latest.get(seat)
    if (!ballot || rev > ballot.rev) {
      latest.set(seat, { rev, picks: new Set([pick]) })
    } else if (rev === ballot.rev) {
      ballot.picks.add(pick)
    }
  }

  let a = 0
  let b = 0
  for (const { picks } of latest.values()) {
    if (picks.size !== 1) continue
    if (picks.has('A')) a++
    else b++
  }

  // Quorum requires three participating seats. A disputed seat counts
  // towards attendance but contributes no vote to the tally.
  let result: string
  if (latest.size < 3) result = 'WAIT'
  else if (a + b < latest.size) result = 'CONFLICT'
  else if (a !== b) result = a > b ? 'A' : 'B'
  else result = x.baseline === 'A' || x.baseline === 'B' ? x.baseline : 'TIE'

  return x.explain ? `${result}|${a},${b}` : result
}
