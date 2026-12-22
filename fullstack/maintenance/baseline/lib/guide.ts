import { PrismaClient } from "@prisma/client"

const db = new PrismaClient()

export async function tour() {
  return db.stop.findMany({ orderBy: { id: "asc" } })
}
