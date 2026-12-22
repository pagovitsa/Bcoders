import { NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { current, hash, login, logout } from '../../../lib/auth'
import { db, Failure, identity, reject } from '../../../lib/db'
import { board, book, departure, lookup, state } from '../../../lib/transit'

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

async function handle(request: Request, op: string) {
  const url = new URL(request.url)
  const post = request.method === 'POST'
  const body: Input = post ? await parse(request) : {}
  if (post && op === 'login') {
    shape(body, 'username password')
    const { username, password } = credentials(body)
    return login(username, password, request.headers.get('origin')!.startsWith('https:'))
  }
  const user = await current()
  const { tenant } = user
  function requireRole(role: string) {
    if (user.role !== role) reject(403, 'Χωρίς δικαίωμα πρόσβασης')
  }
  if (!post) {
    if (op === 'state') return state(user)
    if (op === 'vouchers') {
      requireRole('staff')
      return lookup(tenant, text(url.searchParams.get('code')).toUpperCase())
    }
    return reject(404, 'Δεν βρέθηκε')
  }
  switch (op) {
    case 'logout':
      shape(body, '')
      await logout()
      return {}
    case 'staff': {
      requireRole('admin')
      shape(body, 'username password role')
      const { username, password } = credentials(body)
      const role = text(body.role, /^(staff|driver)$/)
      return db.user.create({ data: { tenant, username, password: await hash(password), role }, select: identity })
    }
    case 'vehicles':
      requireRole('admin')
      shape(body, 'name capacity')
      return db.vehicle.create({ data: { tenant, name: text(body.name), capacity: count(body.capacity) } })
    case 'departures': {
      requireRole('admin')
      shape(body, 'name vehicleId driverId startsAt')
      const date = text(body.startsAt, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d{3})?Z$/)
      const startsAt = new Date(date)
      if (!Number.isFinite(startsAt.getTime()) || startsAt.toISOString() !== date.replace(/(\d\d:\d\d:\d\d)Z$/, '$1.000Z')
          || startsAt <= new Date()) invalid()
      return departure(tenant, text(body.name), text(body.vehicleId), text(body.driverId), startsAt)
    }
    case 'bookings':
      requireRole('staff')
      shape(body, 'outboundId returnId seats key')
      return book(user, text(body.outboundId), text(body.returnId), count(body.seats),
        text(body.key, /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i).toLowerCase())
    case 'board':
      requireRole('driver')
      shape(body, 'code departureId')
      return board(user, text(body.code).toUpperCase(), text(body.departureId))
    default:
      return reject(404, 'Δεν βρέθηκε')
  }
}

async function route(request: Request, ctx: { params: Promise<{ operation: string }> }) {
  const headers = { 'Cache-Control': 'private, no-store' }
  try {
    const { operation } = await ctx.params
    return NextResponse.json(await handle(request, operation), { headers })
  } catch (error) {
    if (error instanceof Failure) return NextResponse.json({ error: error.message }, { status: error.status, headers })
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')
      return NextResponse.json({ error: 'Η καταχώριση υπάρχει ήδη' }, { status: 409, headers })
    return NextResponse.json({ error: 'Αδυναμία επεξεργασίας' }, { status: 500, headers })
  }
}
export { route as GET, route as POST }
