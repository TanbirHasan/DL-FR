import type { Metadata } from "next";
import { PrivateShell } from "@/components/layout/private-shell";

export const metadata: Metadata = {
  title: "Ontik | Daily Life",
  robots: { index: false, follow: false },
};

export default function OntikLayout({ children }: { children: React.ReactNode }) {
  return <PrivateShell>{children}</PrivateShell>;
}
