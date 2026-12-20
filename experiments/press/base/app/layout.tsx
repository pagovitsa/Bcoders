import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Κύμα • Εργαστήριο αφίσας",
  description: "Σχεδίασε την αφίσα της μουσικής σου βραδιάς και κατέβασέ τη σε SVG.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="el"><body>{children}</body></html>;
}
