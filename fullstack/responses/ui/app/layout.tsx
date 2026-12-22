import type { ReactNode } from "react"
import "./style.css"

export const metadata = { title: "Γραμμή · Διαχείριση μετακινήσεων" }

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="el"><body>
    <header><div className="bar">
      <strong><svg width="35" height="28" viewBox="0 0 35 28" aria-hidden="true">
        <path d="M5 22h7L22 6h8" stroke="#92efd4" strokeWidth="4" fill="none"/>
        <circle cx="5" cy="22" r="5" fill="white"/><circle cx="30" cy="6" r="5" fill="white"/>
      </svg>Γραμμή</strong>
      <span>Ιδιωτική δοκιμή</span>
    </div></header>
    <main>{children}</main>
  </body></html>
}
