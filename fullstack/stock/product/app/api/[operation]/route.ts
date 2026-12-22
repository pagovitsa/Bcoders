import { NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { current, login, logout } from '../../../lib/auth'
import { Failure, reject } from '../../../lib/db'
import { move, restore, state } from '../../../lib/stock'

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
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 10000) invalid()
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
  if (url.search) invalid()
  if (!post && op === 'state') return state(user)
  if (!post) return reject(404, 'Δεν βρέθηκε')
  if (op === 'logout') {
    shape(body, '')
    await logout()
    return {}
  }
  if (op === 'return') {
    shape(body, 'id')
    return restore(user, text(body.id))
  }
  if (op !== 'transfer' && op !== 'reserve') return reject(404, 'Δεν βρέθηκε')
  shape(body, op === 'reserve' ? 'warehouse sku quantity key' : 'from to sku quantity key')
  const sku = text(body.sku, /^P[12]$/)
  const quantity = count(body.quantity)
  const key = text(body.key, /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i).toLowerCase()
  if (op === 'reserve') return move(user, { sku, quantity, key, warehouse: text(body.warehouse, /^[ab]$/) })
  const from = text(body.from, /^[ab]$/)
  const to = text(body.to, /^[ab]$/)
  if (from === to) invalid()
  return move(user, { sku, quantity, key, from, to })
}

async function route(request: Request, ctx: { params: Promise<{ operation: string }> }) {
  const micros = () => String(Math.floor((performance.timeOrigin + performance.now()) * 1000))
  const headers = { 'Cache-Control': 'private, no-store', 'x-start-us': micros() }
  const timed = () => ({ ...headers, 'x-end-us': micros() })
  try {
    const { operation } = await ctx.params
    return NextResponse.json(await handle(request, operation), { headers: timed() })
  } catch (error) {
    if (error instanceof Failure) return NextResponse.json({ error: error.message }, { status: error.status, headers: timed() })
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')
      return NextResponse.json({ error: 'Η καταχώριση υπάρχει ήδη' }, { status: 409, headers: timed() })
    return NextResponse.json({ error: 'Αδυναμία επεξεργασίας' }, { status: 500, headers: timed() })
  }
}
export { route as GET, route as POST }
