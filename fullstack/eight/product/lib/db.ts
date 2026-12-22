import { PrismaClient } from '@prisma/client'

const shared = globalThis as typeof globalThis & { garden?: PrismaClient }
export const db = shared.garden ??= new PrismaClient()
