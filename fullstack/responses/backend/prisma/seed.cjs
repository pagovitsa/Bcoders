const { PrismaClient } = require('@prisma/client')
const { randomBytes, scryptSync } = require('node:crypto')
const db = new PrismaClient()
async function seed() {
  const password = process.env.SEED_PASSWORD
  if (!password || password.length < 12 || password.length > 128) throw Error('SEED_PASSWORD length 12–128 required')
  await db.$transaction(['a','b'].map(tenant => {
    const salt = randomBytes(16).toString('hex')
    const username = 'admin-' + tenant
    return db.user.upsert({
      where: { username }, update: {},
      create: { username, tenant, role: 'admin', password: salt + ':' + scryptSync(password, salt, 64).toString('hex') }
    })
  }))
}
seed().finally(() => db.$disconnect())
