import { PrismaClient } from '@prisma/client'
const cache = globalThis as typeof globalThis & { pool?: PrismaClient }
export const db = cache.pool ??= new PrismaClient()
export const identity = { id: true, username: true, tenant: true, role: true, active: true } as const
export class Failure extends Error {
  constructor(public status: number, message: string) { super(message) }
}
export function reject(status: number, message: string): never {
  throw new Failure(status, message)
}
