import { randomBytes } from 'node:crypto'
import type { Prisma, Voucher } from '@prisma/client'
import { db, identity, reject } from './db'
import type { current } from './auth'

export type Actor = Awaited<ReturnType<typeof current>>
export type Tx = Prisma.TransactionClient
const ticket = { code: true, outboundId: true, returnId: true, seats: true, boarded: true, fare: true,
  serviceCents: true, onboardCents: true, paid: true, expiresAt: true, status: true } as const
const missing = (): never => reject(404, 'Δεν βρέθηκε')
const conflict = (): never => reject(409, 'Η ενέργεια δεν επιτρέπεται στην τρέχουσα κατάσταση')

// Each isolated demo database owns one inventory lock. No network effects under this lock.
// ReadCommitted takes a fresh snapshot after a waiting lock acquisition.
export function inventory<T>(user: Actor | null, run: (tx: Tx) => Promise<T>) {
  return db.$transaction(async tx => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(621301)`
    if (user && !await tx.user.findFirst({
      where: { id: user.id, tenant: user.tenant, active: true, role: user.role }, select: { id: true }
    })) reject(401, 'Ληγμένη συνεδρία')
    const expired = await tx.voucher.findMany({ where: { status: 'held', expiresAt: { lte: new Date() } } })
    for (const voucher of expired) {
      await release(tx, voucher)
      await tx.voucher.update({ where: { code: voucher.code }, data: { status: 'expired' } })
    }
    return run(tx)
  }, { isolationLevel: 'ReadCommitted', maxWait: 10000, timeout: 10000 })
}

export async function version(tx: Tx, tenant: string) {
  return (await tx.revision.findUnique({ where: { tenant } }))?.version ?? 0
}

export async function state(tx: Tx, user: Actor) {
  const { tenant, role, id } = user
  const staff = role === 'admin'
    ? await tx.user.findMany({ where: { tenant }, select: identity, orderBy: { username: 'asc' } }) : []
  const vehicles = role === 'admin'
    ? await tx.vehicle.findMany({ where: { tenant }, select: { id: true, name: true, capacity: true } }) : []
  const departures = await tx.departure.findMany({
    where: { tenant, ...(role === 'driver' && { driverId: id }) }, orderBy: { startsAt: 'asc' },
    select: { id: true, name: true, vehicleId: true, driverId: true, startsAt: true, capacity: true, available: true }
  })
  const ids = departures.map(d => d.id)
  const assigned = new Set(ids)
  const rows = await tx.voucher.findMany({
    where: { tenant, ...(role === 'driver' && { status: 'confirmed', OR: [{ outboundId: { in: ids } }, { returnId: { in: ids } }] }) },
    select: ticket
  })
  const vouchers = rows.map(row => role !== 'driver' ? row : ({
    code: row.code, seats: row.seats, status: row.status,
    outboundId: assigned.has(row.outboundId) ? row.outboundId : '',
    returnId: assigned.has(row.returnId) ? row.returnId : '',
    boarded: row.boarded.filter(leg => assigned.has(leg))
  }))
  return { user, staff, vehicles, departures, vouchers, version: await version(tx, tenant) }
}

export async function departure(tx: Tx, tenant: string, name: string, vehicleId: string, driverId: string, startsAt: Date) {
  const vehicle = await tx.vehicle.findFirst({ where: { tenant, id: vehicleId } })
  const driver = await tx.user.findFirst({ where: { tenant, id: driverId, role: 'driver', active: true }, select: { id: true } })
  if (!vehicle || !driver) return missing()
  const { capacity } = vehicle
  return tx.departure.create({ data: { tenant, name, vehicleId, driverId, startsAt, capacity, available: capacity } })
}

export async function lookup(tenant: string, code: string, tx: Tx = db) {
  return await tx.voucher.findFirst({ where: { tenant, code }, select: ticket }) ?? missing()
}

async function shareable(tx: Tx, tenant: string, id: string) {
  const leg = await tx.departure.findFirst({ where: { tenant, id } }) ?? missing()
  if (leg.startsAt <= new Date() || leg.capacity !== leg.available ||
      await tx.departure.count({ where: { pool: leg.pool } }) !== 1) conflict()
  return leg
}

export async function share(tx: Tx, tenant: string, departureId: string, partner: string) {
  if (partner === tenant || !await tx.user.count({ where: { tenant: partner, role: 'admin' } })) return missing()
  await shareable(tx, tenant, departureId)
  const token = randomBytes(24).toString('hex')
  const data = { tenant, departureId, partner, token, expiresAt: new Date(Date.now() + 900000) }
  await tx.invite.upsert({ where: { departureId }, create: data, update: data })
  return { token }
}

export async function accept(tx: Tx, tenant: string, departureId: string, token: string) {
  const invite = await tx.invite.findFirst({ where: { token, partner: tenant, expiresAt: { gt: new Date() } } }) ?? missing()
  const owner = await shareable(tx, invite.tenant, invite.departureId)
  const guest = await shareable(tx, tenant, departureId)
  if (guest.capacity !== owner.capacity || guest.startsAt.getTime() !== owner.startsAt.getTime()) conflict()
  await tx.departure.update({ where: { tenant, id: departureId }, data: { pool: owner.pool } })
  await tx.invite.deleteMany({ where: { departureId: { in: [owner.id, guest.id] } } })
  return {}
}

// Only the seat counter crosses tenant boundaries after both admins agree to a shared departure.
async function adjust(tx: Tx, pool: string, delta: number) {
  const peers = await tx.departure.count({ where: { pool } })
  const result = await tx.departure.updateMany({
    where: { pool, ...(delta < 0 && { available: { gte: -delta } }) },
    data: { available: { increment: delta } }
  })
  if (!peers || result.count !== peers) reject(409, 'Δεν υπάρχουν αρκετές θέσεις')
}

async function release(tx: Tx, voucher: Voucher) {
  const legs = await tx.departure.findMany({ where: {
    tenant: voucher.tenant, id: { in: [voucher.outboundId, voucher.returnId] }
  } })
  if (legs.length !== 2) conflict()
  for (const leg of legs) await adjust(tx, leg.pool, voucher.seats)
}

async function reserve(tx: Tx, tenant: string, outboundId: string, returnId: string, seats: number) {
  if (outboundId === returnId) reject(400, 'Απαιτούνται δύο διαφορετικά σκέλη')
  const legs = await tx.departure.findMany({
    where: { tenant, id: { in: [outboundId, returnId] } }, orderBy: { startsAt: 'asc' }
  })
  if (legs.length !== 2) return missing()
  if (legs[0].id !== outboundId || legs[0].startsAt >= legs[1].startsAt || legs[0].startsAt <= new Date()
      || legs[0].pool === legs[1].pool) reject(400, 'Μη έγκυρη σειρά ή ώρα αναχώρησης')
  for (const leg of legs) await adjust(tx, leg.pool, -seats)
  return legs[0].startsAt
}

type Group = { adults: number, children: number, offer: 'SAVE10' | null }
const month = new Intl.DateTimeFormat('en', { timeZone: 'Europe/Athens', month: 'numeric' })

function highSeason(departure: Date) {
  return [6,7,8].includes(Number(month.format(departure)))
}

function price(group: Group, departure: Date) {
  const peak = highSeason(departure)
  const gross = (peak ? 800 : 600) * (2 * group.adults + group.children)
  const discountCents = group.offer ? gross / 10 : 0
  return { serviceCents: gross - discountCents, fare: { ...group, discountCents, season: peak ? 'peak' : 'regular' } }
}

function sameGroup(fare: Prisma.JsonValue, group?: Group) {
  if (!group) return fare === null
  return fare && typeof fare === 'object' && !Array.isArray(fare) && fare.adults === group.adults &&
    fare.children === group.children && fare.offer === group.offer
}

export async function book(tx: Tx, user: Actor, outboundId: string, returnId: string, seats: number, key: string, ttlSeconds: number | null, group?: Group) {
  const { tenant, id: staffId } = user
  const existing = await tx.voucher.findFirst({ where: { tenant, staffId, key } })
  if (existing) {
    if (existing.originalOut !== outboundId || existing.originalBack !== returnId ||
        existing.seats !== seats || existing.ttlSeconds !== ttlSeconds || !sameGroup(existing.fare, group)) conflict()
    return lookup(tenant, existing.code, tx)
  }
  const start = await reserve(tx, tenant, outboundId, returnId, seats)
  const code = randomBytes(10).toString('hex').toUpperCase()
  const voucher = await tx.voucher.create({
    data: { tenant, staffId, key, seats, outboundId, returnId, code,
      originalOut: outboundId, originalBack: returnId, createdAt: new Date(),
      ...(group ? price(group, start) : { serviceCents: 1234 * seats }), onboardCents: 5000 * seats,
      ttlSeconds, expiresAt: ttlSeconds ? new Date(Date.now() + ttlSeconds * 1000) : null,
      status: ttlSeconds ? 'held' : 'confirmed'
    }, select: ticket
  })
  if (!ttlSeconds) await tx.outbox.create({ data: { code } })
  return voucher
}

export async function board(tx: Tx, user: Actor, code: string, departureId: string) {
  const { tenant, id: driverId } = user
  const voucher = await tx.voucher.findFirst({
    where: { tenant, code, status: 'confirmed', OR: [
      { outboundId: departureId, outbound: { tenant, driverId } },
      { returnId: departureId, inbound: { tenant, driverId } }
    ] }
  }) ?? missing()
  if (!voucher.boarded.includes(departureId)) {
    await tx.boarding.create({ data: { tenant, code, departureId, driverId, createdAt: new Date() } })
    await tx.voucher.update({ where: { tenant, code }, data: { boarded: { push: departureId } } })
  }
  return {}
}

export async function pay(tx: Tx, tenant: string, code: string, transactionId: string) {
  const voucher = await tx.voucher.findFirst({ where: { tenant, code } }) ?? missing()
  const existing = await tx.receipt.findFirst({ where: { tenant, OR: [{ code }, { transactionId }] } })
  if (existing) {
    if (existing.code !== code || existing.transactionId !== transactionId) conflict()
    return { receipt: existing }
  }
  const review = await tx.review.findFirst({ where: { tenant, OR: [{ code }, { transactionId }] } })
  if (review && (review.code !== code || review.transactionId !== transactionId)) conflict()
  if (voucher.status === 'expired' || voucher.status === 'cancelled') {
    if (!review) await tx.review.create({ data: { tenant, code, transactionId } })
    return { review: true }
  }
  if (voucher.paid || !voucher.serviceCents || !['held','confirmed'].includes(voucher.status)) conflict()
  const { serviceCents, onboardCents } = voucher
  await tx.simCall.create({ data: { tenant, code, transactionId, kind: 'receipt' } })
  const receipt = await tx.receipt.create({ data: { tenant, code, transactionId, serviceCents, onboardCents } })
  await tx.voucher.update({ where: { tenant, code }, data: { status: 'confirmed', paid: true } })
  if (voucher.status === 'held') await tx.outbox.create({ data: { code } })
  return { receipt }
}

export async function modify(tx: Tx, tenant: string, code: string, op: 'cancel' | 'refund' | 'change', legs?: [string,string]) {
  const voucher = await tx.voucher.findFirst({ where: { tenant, code } }) ?? missing()
  if ((op === 'cancel' && voucher.status === 'cancelled') || (op === 'refund' && voucher.status === 'refunded'))
    return lookup(tenant, code, tx)
  if (voucher.boarded.length || !['held','confirmed'].includes(voucher.status)) conflict()
  if ((op === 'cancel' && voucher.paid) || (op === 'refund' && !voucher.paid)) conflict()
  await release(tx, voucher)
  if (legs) {
    const [outboundId, returnId] = legs
    const next = await reserve(tx, tenant, outboundId, returnId, voucher.seats)
    // An ordinary reschedule cannot silently change the agreed tariff.
    const fare = voucher.fare
    if (fare !== null && (typeof fare !== 'object' || Array.isArray(fare) ||
        fare.season !== (highSeason(next) ? 'peak' : 'regular'))) conflict()
    return tx.voucher.update({ where: { tenant, code }, data: { outboundId, returnId }, select: ticket })
  }
  if (op === 'refund') {
    const receipt = await tx.receipt.findFirst({ where: { tenant, code } }) ?? conflict()
    await tx.simCall.create({ data: { tenant, code, transactionId: receipt.transactionId, kind: 'refund' } })
  }
  return tx.voucher.update({
    where: { tenant, code }, data: { status: op === 'refund' ? 'refunded' : 'cancelled' }, select: ticket
  })
}
