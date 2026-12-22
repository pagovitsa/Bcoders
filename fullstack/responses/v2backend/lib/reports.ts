import { reject } from './db'
import { version, type Tx } from './transit'

const athens = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Athens', year: 'numeric', month: '2-digit', day: '2-digit'
})

const hour = new Intl.DateTimeFormat('en', { timeZone: 'Europe/Athens', hour: '2-digit', hourCycle: 'h23' })

export async function report(tx: Tx, tenant: string, day: string | null, shift: string | null) {
  if (shift !== null && (!day || !['morning','evening'].includes(shift))) reject(400, 'Μη έγκυρη βάρδια')
  if (day !== null && (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(Date.parse(day))
      || new Date(day).toISOString().slice(0,10) !== day)) reject(400, 'Μη έγκυρη ημερομηνία')
  const included = ({ createdAt }: { createdAt: Date | null }) => !day || (createdAt && athens.format(createdAt) === day &&
    (!shift || (Number(hour.format(createdAt)) < 12 ? 'morning' : 'evening') === shift))
  const where = { tenant }
  const vouchers = (await tx.voucher.findMany({ where, select: {
    code: true, seats: true, outboundId: true, returnId: true, status: true, paid: true,
    serviceCents: true, onboardCents: true, createdAt: true, ttlSeconds: true, fare: true
  } })).filter(included)
  const allReceipts = await tx.receipt.findMany({ where })
  const receipts = allReceipts.filter(included)
  const reviews = (await tx.review.findMany({ where })).filter(included)
  const calls = (await tx.simCall.findMany({ where })).filter(included)
  const boardings = (await tx.boarding.findMany({ where })).filter(included)
  const outbox = (await tx.outbox.findMany({ where: { voucher: { tenant } } })).filter(included)
  const refunded = new Set(calls.filter(c => c.kind === 'refund').map(c => c.code))
  return {
    tenant, day, shift, vouchers, receipts, reviews, calls, boardings, outbox,
    serviceCents: receipts.reduce((sum,r) => sum + r.serviceCents, 0),
    onboardCents: receipts.reduce((sum,r) => sum + r.onboardCents, 0),
    refundCents: allReceipts.reduce((sum,r) => sum + (refunded.has(r.code) ? r.serviceCents : 0), 0)
  }
}

async function publicData(tx: Tx, tenant: string) {
  const departures = await tx.departure.findMany({
    where: { tenant, startsAt: { gt: new Date() } }, orderBy: { startsAt: 'asc' },
    select: { id: true, name: true, startsAt: true, capacity: true, available: true }
  })
  return { tenant, name: tenant.toUpperCase(), departures }
}

type Entry = { revision: number, data: Awaited<ReturnType<typeof publicData>>, expires: number }
const schedules = new Map<string,Entry>()

export async function schedule(tx: Tx, tenant: string, headers: Headers) {
  const revision = await version(tx, tenant)
  if (!revision) reject(404, 'Δεν βρέθηκε')
  const cached = schedules.get(tenant)
  if (cached && cached.revision === revision && cached.expires > Date.now()) {
    headers.set('x-cache','HIT')
    return cached.data
  }
  const data = await publicData(tx, tenant)
  const expires = Math.min(Date.now() + 30000, data.departures[0]?.startsAt.getTime() ?? Infinity)
  schedules.set(tenant, { revision, data, expires })
  headers.set('x-cache','MISS')
  return data
}
