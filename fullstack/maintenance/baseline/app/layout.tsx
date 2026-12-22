import type { ReactNode } from "react"
import "./guide.css"

export const metadata = { title: "Μουσείο Τεχνών · Ακουστικός οδηγός" }

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="el"><body>{children}</body></html>
}
