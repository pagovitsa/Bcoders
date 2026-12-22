export type User = { id: string, username: string, active: boolean, tenant: string, role: "admin" | "staff" | "driver" }
export type Departure = {
  id: string, name: string, startsAt: string, vehicleId: string,
  driverId: string, available: number, capacity: number
}
export type Fare = { adults: number, children: number, offer: "SAVE10" | null }
export type Voucher = { fare: (Fare & { season: "peak" | "regular", discountCents: number }) | null, code: string, seats: number, outboundId: string, returnId: string, boarded: string[]
  status: "confirmed" | "held" | "cancelled" | "refunded" | "expired"
  serviceCents: number, onboardCents: number, paid: boolean, expiresAt: string | null
}
export type Report = {
  day: string | null, shift: "morning" | "evening" | null
  vouchers: unknown[], receipts: unknown[], reviews: unknown[], boardings: unknown[]
  serviceCents: number, onboardCents: number, refundCents: number
}
export type State = {
  version: number, user: User, staff: User[], vehicles: { id: string, name: string, capacity: number }[],
  departures: Departure[], vouchers: Voucher[]
}

export function when(d: Departure) {
  return new Date(d.startsAt).toLocaleString("el-GR", { dateStyle: "short", timeStyle: "short", hour12: false, timeZone: "Europe/Athens" })
}

export class RequestError extends Error {
  constructor(public status: number) {
    super()
  }
}

export async function api<T>(path: string, body?: object, signal?: AbortSignal): Promise<T> {
  const res = await fetch("/api/" + path, body
    ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
    : { cache: "no-store", signal })
  if (!res.ok) throw new RequestError(res.status)
  return res.json()
}
