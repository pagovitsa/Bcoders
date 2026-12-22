export type User = { id: string, username: string, tenant: string, role: "admin" | "staff" | "driver" }
export type Departure = {
  id: string, name: string, startsAt: string, vehicleId: string,
  driverId: string, available: number, capacity: number
}
export type Voucher = { code: string, seats: number, outboundId: string, returnId: string, boarded: string[] }
export type State = {
  user: User, staff: User[], vehicles: { id: string, name: string, capacity: number }[],
  departures: Departure[], vouchers: Voucher[]
}

export function when(d: Departure) {
  return new Date(d.startsAt).toLocaleString("el-GR", { dateStyle: "short", timeStyle: "short", hour12: false })
}

export class RequestError extends Error {
  constructor(public status: number) {
    super()
  }
}

export async function api<T>(path: string, body?: object): Promise<T> {
  const res = await fetch("/api/" + path, body
    ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
    : { cache: "no-store" })
  if (!res.ok) throw new RequestError(res.status)
  return res.json()
}
