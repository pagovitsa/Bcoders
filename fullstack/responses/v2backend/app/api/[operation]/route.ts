import { NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { current, hash, login, logout } from '../../../lib/auth'
import { Failure, identity, reject } from '../../../lib/db'
import { accept, board, book, departure, inventory, lookup, modify, pay, share, state, version } from '../../../lib/transit'

import { report, schedule } from '../../../lib/reports'

type Input = Record<string, unknown>
function invalid(): never { return reject(400, 'Μη έγκυρα στοιχεία') }
function shape(body: Input, keys: string) {
  const fields = keys ? keys.split(' ') : []
  if (Object.keys(body).length !== fields.length || fields.some(k => !Object.hasOwn(body, k))) invalid()
}
function text(value: unknown, pattern = /^[^\u0000-\u001f]{1,100}$/u) {
  if (typeof value !== 'string' || value !== value.trim() || !pattern.test(value)) invalid()
  return value
}
function group(value: unknown, seats: number): { adults: number, children: number, offer: 'SAVE10' | null } | undefined {
  if (value === undefined) return
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid()
  const fields = value as Input
  shape(fields, 'adults children offer')
  const adults = count(fields.adults)
  const { children, offer } = fields
  if (typeof children !== 'number' || !Number.isInteger(children) || children < 0 ||
      adults + children !== seats || (offer !== null && offer !== 'SAVE10')) invalid()
  return { adults, children, offer }
}
function count(value: unknown) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 200) invalid()
  return value
}
function credentials(body: Input) {
  const username = text(body.username, /^[A-Za-z0-9._-]{3,64}$/).toLowerCase()
  if (typeof body.password !== 'string' || body.password.length < 12 || body.password.length > 128) invalid()
  return { username, password: body.password }
}
async function parse(request: Request): Promise<Input> {
  const origin = request.headers.get('origin')
  if (!origin || !['https://', 'http://'].some(scheme => origin === scheme + request.headers.get('host')))
    reject(403, 'Μη έγκυρη προέλευση')
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') invalid()
  const reader = request.body?.getReader()
  if (!reader) invalid()
  const decoder = new TextDecoder()
  let raw = '', size = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > 4096) {
      await reader.cancel()
      reject(413, 'Υπέρβαση μεγέθους')
    }
    raw += decoder.decode(value, { stream: true })
  }
  try {
    const body = JSON.parse(raw + decoder.decode())
    if (body && typeof body === 'object' && !Array.isArray(body)) return body
  } catch { return invalid() }
  return invalid()
}

async function handle(request: Request, op: string, headers: Headers) {
  const url = new URL(request.url)
  const post = request.method === 'POST'
  const body: Input = post ? await parse(request) : {}
  if (post && op === 'login') {
    shape(body, 'username password')
    const { username, password } = credentials(body)
    return login(username, password, request.headers.get('origin')!.startsWith('https:'))
  }

  if (!post && op === 'schedule') {
    const tenant = text(url.searchParams.get('tenant'), /^[ab]$/)
    return inventory(null, tx => schedule(tx, tenant, headers))
  }
  const user = await current()
  const { tenant } = user
  function requireRole(role: string) {
    if (user.role !== role) reject(403, 'Χωρίς δικαίωμα πρόσβασης')
  }
  if (post && op === 'logout') {
    shape(body, '')
    await logout()
    return {}
  }
  if (post && op === 'staff') {
    requireRole('admin')
    shape(body, 'username password role')
    const { username, password } = credentials(body)
    const role = text(body.role, /^(staff|driver)$/)
    const encoded = await hash(password)
    return inventory(user, tx => tx.user.create({ data: { tenant, username, password: encoded, role }, select: identity }))
  }
  if (url.searchParams.getAll('tenant').some(value => value !== tenant)) reject(403, 'Άλλη επιχείρηση')
  return inventory<unknown>(user, async tx => {
    if (!post) {
      if (op === 'state') return state(tx, user)
      if (op === 'version') return { version: await version(tx, tenant) }
      if (op === 'report' || op === 'export') {
        if (user.role === 'driver') reject(403, 'Χωρίς πρόσβαση')
        if (url.searchParams.getAll('day').length > 1 || url.searchParams.getAll('shift').length > 1) invalid()
        return report(tx, tenant, url.searchParams.get('day'), url.searchParams.get('shift'))
      }
      if (op === 'vouchers') {
        requireRole('staff')
        return lookup(tenant, text(url.searchParams.get('code')).toUpperCase(), tx)
      }
      return reject(404, 'Δεν βρέθηκε')
    }
    switch (op) {
      case 'revoke': {
        requireRole('admin')
        shape(body, 'userId')
        const id = text(body.userId)
        const result = await tx.user.updateMany({
          where: { id, tenant, role: { in: ['staff','driver'] } }, data: { active: false }
        })
        if (!result.count) reject(404, 'Δεν βρέθηκε')
        await tx.session.deleteMany({ where: { userId: id } })
        return {}
      }
      case 'share':
        requireRole('admin')
        shape(body, 'departureId partner')
        return share(tx, tenant, text(body.departureId), text(body.partner))
      case 'accept':
        requireRole('admin')
        shape(body, 'departureId token')
        return accept(tx, tenant, text(body.departureId), text(body.token))
      case 'pay':
        requireRole('staff')
        shape(body, 'code transactionId')
        return pay(tx, tenant, text(body.code).toUpperCase(), text(body.transactionId, /^[A-Za-z0-9._-]{3,100}$/))
      case 'cancel':
      case 'refund':
        requireRole('staff')
        shape(body, 'code')
        return modify(tx, tenant, text(body.code).toUpperCase(), op)
      case 'change':
        requireRole('staff')
        shape(body, 'code outboundId returnId')
        return modify(tx, tenant, text(body.code).toUpperCase(), op, [text(body.outboundId), text(body.returnId)])
      case 'vehicles':
        requireRole('admin')
        shape(body, 'name capacity')
        return tx.vehicle.create({ data: { tenant, name: text(body.name), capacity: count(body.capacity) } })
      case 'departures': {
        requireRole('admin')
        shape(body, 'name vehicleId driverId startsAt')
        const date = text(body.startsAt, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d{3})?Z$/)
        const startsAt = new Date(date)
        if (!Number.isFinite(startsAt.getTime()) || startsAt.toISOString() !== date.replace(/(\d\d:\d\d:\d\d)Z$/, '$1.000Z')
            || startsAt <= new Date()) invalid()
        return departure(tx, tenant, text(body.name), text(body.vehicleId), text(body.driverId), startsAt)
      }
      case 'holds':
      case 'bookings': {
        requireRole('staff')
        const keys = op === 'holds' ? 'outboundId returnId seats key ttlSeconds' : 'outboundId returnId seats key'
        shape(body, Object.hasOwn(body,'fare') ? keys + ' fare' : keys)
        const seats = count(body.seats)
        const ttl = op === 'holds' ? body.ttlSeconds : null
        if (op === 'holds' && (typeof ttl !== 'number' || !Number.isInteger(ttl) || ttl < 1 || ttl > 900)) invalid()
        return book(tx, user, text(body.outboundId), text(body.returnId), seats,
          text(body.key, /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i).toLowerCase(),
          typeof ttl === 'number' ? ttl : null, group(body.fare, seats))
      }
      case 'board':
        requireRole('driver')
        shape(body, 'code departureId')
        return board(tx, user, text(body.code).toUpperCase(), text(body.departureId))
      default:
        return reject(404, 'Δεν βρέθηκε')
    }
  })
}

const micros = () => String(Math.floor((performance.timeOrigin + performance.now()) * 1000))
async function route(request: Request, ctx: { params: Promise<{ operation: string }> }) {
  const headers = new Headers({ 'Cache-Control': 'private, no-store', 'x-start-us': micros() })
  function response(body: unknown, status: number) {
    headers.set('x-end-us', micros())
    return NextResponse.json(body, { headers, status })
  }
  try {
    const { operation } = await ctx.params
    return response(await handle(request, operation, headers), 200)
  } catch (error) {
    if (error instanceof Failure) return response({ error: error.message }, error.status)
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')
      return response({ error: 'Η καταχώριση υπάρχει ήδη' }, 409)
    return response({ error: 'Αδυναμία επεξεργασίας' }, 500)
  }
}
export { route as GET, route as POST }
