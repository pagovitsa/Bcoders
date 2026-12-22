const { PrismaClient } = require("@prisma/client")
const db = new PrismaClient()
db.stop.createMany({
  data: [
    { id: "hall", title: "Η μεγάλη αίθουσα", minutes: 12 },
    { id: "kiln", title: "Το καμίνι", minutes: 2 },
    { id: "loom", title: "Ο αργαλειός", minutes: 5 }
  ],
  skipDuplicates: true
}).catch(error => {
  console.error(error.message)
  process.exitCode = 1
}).finally(() => db.$disconnect())
