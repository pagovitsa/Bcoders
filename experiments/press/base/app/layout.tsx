import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Κύμα • Εργαστήριο αφίσας",
  icons: {icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%2316325f'/%3E%3Cpath d='M4 16h4l4-9 7 18 5-9h4' fill='none' stroke='white' stroke-width='3'/%3E%3C/svg%3E"},
  description: "Σχεδίασε την αφίσα της μουσικής σου βραδιάς και κατέβασέ τη σε SVG.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="el"><body>{children}</body></html>;
}
