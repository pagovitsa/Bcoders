import { db, reject } from './db'
import type { current } from './auth'

type Actor = Awaited<ReturnType<typeof current>>
type Order = { sku: string, quantity: number, key: string }
type Movement = (Order & { warehouse: string }) | (Order & { from: string, to: string })
const reservation = { id: true, warehouse: true, sku: true, quantity: true, returned: true } as const
const transfer = { id: true, from: true, to: true, sku: true, quantity: true } as const
const forbidden = (): never => reject(403, 'Δεν έχετε πρόσβαση σε αυτή την ενέργεια.')
const conflict = (): never => reject(409, 'Το αίτημα έχει ήδη χρησιμοποιηθεί με διαφορετικά στοιχεία.')

export async function state(user: Actor) {
  const where = user.role === 'manager' ? {} : { warehouse: user.warehouse ?? forbidden() }
  return db.$transaction(async tx => ({
    user,
    stock: await tx.stock.findMany({ where, orderBy: [{ warehouse: 'asc' }, { sku: 'asc' }] }),
    reservations: await tx.reservation.findMany({ where, select: reservation, orderBy: { id: 'asc' } }),
    transfers: user.role === 'manager' ? await tx.transfer.findMany({ select: transfer }) : []
  }), { isolationLevel: 'RepeatableRead' })
}

export async function move(user: Actor, order: Movement) {
  const { id: userId } = user
  const { sku, quantity, key } = order
  const warehouse = 'warehouse' in order ? order.warehouse : order.from
  if ('warehouse' in order) {
    if (user.role !== 'clerk' || user.warehouse !== warehouse) forbidden()
  } else if (user.role !== 'manager') forbidden()
  return db.$transaction(async tx => {
    // Same issuer replays wait here. Independent clerks contend only on the stock row.
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`
    const where = { userId_key: { userId, key } }
    if ('warehouse' in order) {
      const prior = await tx.reservation.findUnique({ where, select: reservation })
      if (prior) {
        if (prior.warehouse !== warehouse || prior.sku !== sku || prior.quantity !== quantity) conflict()
        return prior
      }
    } else {
      const prior = await tx.transfer.findUnique({ where, select: transfer })
      if (prior) {
        if (prior.from !== warehouse || prior.to !== order.to || prior.sku !== sku || prior.quantity !== quantity) conflict()
        return prior
      }
      await tx.$queryRaw`SELECT warehouse FROM "Stock" WHERE sku = ${sku} ORDER BY warehouse FOR UPDATE`
    }
    const updated = await tx.stock.updateMany({
      where: { warehouse, sku, available: { gte: quantity } }, data: { available: { decrement: quantity } }
    })
    if (!updated.count) reject(409, 'Δεν επαρκεί το απόθεμα. Ελέγξτε τη διαθεσιμότητα.')
    if ('warehouse' in order) {
      const [saved] = await tx.reservation.createManyAndReturn({ data: [{ ...order, userId }], select: reservation })
      if (!saved) reject(500, 'Η δέσμευση δεν αποθηκεύτηκε.')
      return saved
    }
    const incoming = await tx.stock.updateMany({
      where: { warehouse: order.to, sku }, data: { available: { increment: quantity } }
    })
    if (!incoming.count) reject(404, 'Δεν βρέθηκε προορισμός.')
    const [saved] = await tx.transfer.createManyAndReturn({ data: [{ ...order, userId }], select: transfer })
    if (!saved) reject(500, 'Η μεταφορά δεν αποθηκεύτηκε.')
    return saved
  }, { isolationLevel: 'ReadCommitted' })
}

export async function restore(user: Actor, id: string) {
  if (user.role !== 'clerk') forbidden()
  const warehouse = user.warehouse ?? forbidden()
  return db.$transaction(async tx => {
    const changed = await tx.reservation.updateMany({
      where: { warehouse, id, returned: false }, data: { returned: true }
    })
    const row = await tx.reservation.findFirst({ where: { warehouse, id }, select: reservation })
    if (!row) reject(404, 'Η δέσμευση δεν βρέθηκε.')
    // A replay sees a returned row. A suppressed update leaves a live reservation.
    if (!row.returned) reject(500, 'Η επιστροφή δεν αποθηκεύτηκε.')
    if (changed.count) {
      const restored = await tx.stock.updateMany({
        where: { warehouse, sku: row.sku }, data: { available: { increment: row.quantity } }
      })
      if (restored.count !== 1) reject(500, 'Το απόθεμα δεν ενημερώθηκε.')
    }
    return row
  }, { isolationLevel: 'ReadCommitted' })
}
