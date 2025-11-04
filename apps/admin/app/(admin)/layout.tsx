import { AppShell } from "@/components/layout/app-shell";

export default function AdminLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return <AppShell section="admin">{children}</AppShell>;
}
