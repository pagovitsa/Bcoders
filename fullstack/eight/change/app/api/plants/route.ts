import { db } from '../../../lib/db'

const host = '127.0.0.1:39141'
const error = (status: number) => new Response(null, { status })

export async function GET(request: Request) {
  if (request.headers.get('host') !== host) return error(403)
  const plants = await db.plant.findMany({ orderBy: { id: 'asc' } })
  return Response.json(plants, { headers: { 'Cache-Control': 'no-store' } })
}

export async function PUT(request: Request) {
  const headers = request.headers
  if (headers.get('host') !== host || headers.get('origin') !== 'http://' + host) return error(403)
  if (headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return error(415)
  }
  if (!headers.has('content-length')) return error(411)
  if (Number(headers.get('content-length')) > 256) return error(413)
  const data = await request.json().catch(() => null)
  if (!data || typeof data.id !== 'string' || !/^[a-z]{1,16}$/.test(data.id) ||
      typeof data.watered !== 'boolean' || Object.keys(data).length !== 2) return error(400)

  const [plant] = await db.plant.updateManyAndReturn({
    where: { id: data.id }, data: { watered: data.watered },
  })
  return plant ? Response.json(plant) : error(404)
}
