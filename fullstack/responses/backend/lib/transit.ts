import { randomBytes } from 'node:crypto'
import { db, identity, reject } from './db'
import type { current } from './auth'

type Actor = Awaited<ReturnType<typeof current>>
const ticket = { code: true, outboundId: true, returnId: true, seats: true, boarded: true } as const
const missing = () => reject(404, 'Δεν βρέθηκε')
export async function state(user: Actor) {
  const { tenant, role, id } = user
  return db.$transaction(async tx => {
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
      where: { tenant, ...(role === 'driver' && { OR: [{ outboundId: { in: ids } }, { returnId: { in: ids } }] }) },
      select: ticket
    })
    const vouchers = rows.map(row => ({
      ...row,
      outboundId: assigned.has(row.outboundId) ? row.outboundId : '',
      returnId: assigned.has(row.returnId) ? row.returnId : '',
      boarded: row.boarded.filter(leg => assigned.has(leg))
    }))
    return { user, staff, vehicles, departures, vouchers }
  }, { isolationLevel: 'RepeatableRead' })
}

export async function departure(tenant: string, name: string, vehicleId: string, driverId: string, startsAt: Date) {
  return db.$transaction(async tx => {
    const vehicle = await tx.vehicle.findFirst({ where: { tenant, id: vehicleId } })
    const driver = await tx.user.findFirst({ where: { tenant, id: driverId, role: 'driver' }, select: { id: true } })
    if (!vehicle || !driver) return missing()
    const { capacity } = vehicle
    return tx.departure.create({ data: { tenant, name, vehicleId, driverId, startsAt, capacity, available: capacity } })
  })
}

export async function lookup(tenant: string, code: string) {
  return await db.voucher.findFirst({ where: { tenant, code }, select: ticket }) ?? missing()
}

export async function book(user: Actor, outboundId: string, returnId: string, seats: number, key: string) {
  if (outboundId === returnId) reject(400, 'Απαιτούνται δύο διαφορετικά σκέλη')
  const { tenant, id: staffId } = user
  return db.$transaction(async tx => {
    // Serialize replays by issuer before reading the operation key, even when both arrive together.
    const actor = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM "User"
      WHERE id = ${staffId} AND tenant = ${tenant} AND role = 'staff' FOR UPDATE`
    if (!actor.length) reject(403, 'Χωρίς δικαίωμα κράτησης')
    const existing = await tx.voucher.findFirst({ where: { tenant, staffId, key }, select: ticket })
    if (existing) {
      if (existing.outboundId !== outboundId || existing.returnId !== returnId || existing.seats !== seats)
        reject(409, 'Το αίτημα έχει ήδη χρησιμοποιηθεί με άλλα στοιχεία')
      return existing
    }
    const legs = await tx.departure.findMany({
      where: { tenant, id: { in: [outboundId, returnId] } }, orderBy: { startsAt: 'asc' }
    })
    if (legs.length !== 2) return missing()
    if (legs[0].id !== outboundId || legs[0].startsAt >= legs[1].startsAt || legs[0].startsAt <= new Date())
      reject(400, 'Μη έγκυρη σειρά ή ώρα αναχώρησης')
    // A fixed lock order also covers races between different itineraries sharing a leg.
    for (const id of [outboundId, returnId].sort()) {
      const result = await tx.departure.updateMany({
        where: { tenant, id, available: { gte: seats } }, data: { available: { decrement: seats } }
      })
      if (result.count !== 1) reject(409, 'Δεν υπάρχουν αρκετές θέσεις')
    }
    const code = randomBytes(10).toString('hex').toUpperCase()
    const voucher = await tx.voucher.create({
      data: { tenant, staffId, key, seats, outboundId, returnId, code }, select: ticket
    })
    await tx.outbox.create({ data: { code } })
    return voucher
  }, { isolationLevel: 'ReadCommitted' })
}

export async function board(user: Actor, code: string, departureId: string) {
  const { tenant, id: driverId } = user
  return db.$transaction(async tx => {
    const where = {
      tenant, code, OR: [
        { outboundId: departureId, outbound: { tenant, driverId } },
        { returnId: departureId, inbound: { tenant, driverId } }
      ]
    }
    if (!await tx.voucher.findFirst({ where, select: { code: true } })) return missing()
    await tx.voucher.updateMany({
      where: { ...where, NOT: { boarded: { has: departureId } } },
      data: { boarded: { push: departureId } }
    })
    return {}
  })
}
