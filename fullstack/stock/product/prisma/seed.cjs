const { randomBytes, scryptSync } = require('node:crypto')
const { PrismaClient } = require('@prisma/client')
const db = new PrismaClient()
async function seed() {
  const pw = process.env.SEED_PASSWORD
  if (!pw || pw.length < 12 || pw.length > 128) throw Error('SEED_PASSWORD length 12–128 required')
  const data = ['manager','clerk-a','clerk-a2','clerk-b'].map(username => {
    const salt = randomBytes(16).toString('hex')
    const password = salt + ':' + scryptSync(pw, salt, 64).toString('hex')
    return { username, password, role: username === 'manager' ? 'manager' : 'clerk',
      warehouse: username === 'manager' ? null : username[6] }
  })
  await db.$transaction([
    db.user.createMany({ data, skipDuplicates: true }),
    db.stock.createMany({ skipDuplicates: true, data: [
      { warehouse: 'a', sku: 'P1', available: 1 }, { warehouse: 'a', sku: 'P2', available: 8 },
      { warehouse: 'b', sku: 'P1', available: 4 }, { warehouse: 'b', sku: 'P2', available: 2 }
    ] })
  ])
}
seed().finally(() => db.$disconnect())
