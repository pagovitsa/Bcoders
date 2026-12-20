import type { ReactNode } from "react";
export const metadata = { title: "PROJECT_TITLE", icons:{icon:"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Ccircle cx='8' cy='8' r='8' fill='%23222326'/%3E%3C/svg%3E"} };
export default function Layout({children}:{children:ReactNode}) {
  return <html lang="el"><body>{children}</body></html>;
}
