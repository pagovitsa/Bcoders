import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { cookies } from 'next/headers'
import { db, identity, reject } from './db'

const derive = promisify(scrypt)
const digest = (token: string) => createHash('sha256').update(token).digest('hex')
const lifetime = 8 * 3600
const cookie = 'studio_session'

export async function hash(password: string, salt = randomBytes(16).toString('hex')) {
  const value = await derive(password, salt, 64) as Buffer
  return salt + ':' + value.toString('hex')
}

export async function login(username: string, password: string, secure: boolean) {
  const account = await db.user.findUnique({ where: { username }, select: { ...identity, password: true } })
  const candidate = await hash(password, account?.password.split(':')[0])
  if (!account?.active || !timingSafeEqual(Buffer.from(candidate), Buffer.from(account.password))) {
    reject(401, 'Μη έγκυρα στοιχεία')
  }
  const token = randomBytes(32).toString('hex')
  const jar = await cookies()
  const previous = jar.get(cookie)?.value
  await db.$transaction(async tx => {
    if (previous) await tx.session.deleteMany({ where: { token: digest(previous) } })
    await tx.session.create({ data: {
      userId: account.id, token: digest(token), expires: new Date(Date.now() + lifetime * 1000)
    } })
  })
  jar.set(cookie, token, { httpOnly: true, sameSite: 'strict', secure, path: '/', maxAge: lifetime })
  const { id, role, tenant } = account
  return { user: { id, username, role, tenant } }
}

export async function current() {
  const token = (await cookies()).get(cookie)?.value
  const session = token && await db.session.findUnique({
    where: { token: digest(token), expires: { gt: new Date() } },
    select: { user: { select: identity } }
  })
  if (!session || !session.user.active) reject(401, 'Απαιτείται σύνδεση')
  return session.user
}

export async function logout(): Promise<void> {
  'use server'
  const jar = await cookies()
  const token = jar.get(cookie)?.value
  if (token) await db.session.deleteMany({ where: { token: digest(token) } })
  jar.delete(cookie)
}
