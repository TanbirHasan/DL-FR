import { PrivateShell } from "@/components/layout/private-shell";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <PrivateShell showAssistant>{children}</PrivateShell>;
}
