const { PrismaClient } = require('@prisma/client')
const db = new PrismaClient()
db.plant.createMany({
  data: [
    { id: 'a', name: 'Βασιλικός', bed: 'Α1' },
    { id: 'b', name: 'Δυόσμος', bed: 'Β2', watered: true },
    { id: 'c', name: 'Ρίγανη', bed: 'Γ3' },
  ],
}).finally(() => db.$disconnect())
