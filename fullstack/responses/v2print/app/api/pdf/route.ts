import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { current } from '../../../lib/auth'
import { db } from '../../../lib/db'

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams
  const code = params.get('code')
  const width = params.get('width')
  if (!code || !width || !['48','80','102'].includes(width)) return new Response(null,{status:400})
  const actor = await current().catch(() => null)
  if (!actor || actor.role === 'driver') return new Response(null,{status:403})
  const ticket = await db.voucher.findFirst({where:{tenant:actor.tenant,code,status:'confirmed'}})
  if (!ticket) return new Response(null,{status:404})
  const { stdout } = await promisify(execFile)('python3',['-IB','receipt.py',width,ticket.code,String(ticket.seats)],{encoding:'buffer',timeout:5000})
  return new Response(new Uint8Array(stdout),{headers:{'Content-Type':'application/pdf','Cache-Control':'private, no-store'}})
}
