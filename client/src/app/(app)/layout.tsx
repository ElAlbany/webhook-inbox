import { RouteGuard } from "@/features/auth/route-guard";
import { AppShell } from "@/components/layout/app-shell";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <RouteGuard requireAuth>
      <AppShell>{children}</AppShell>
    </RouteGuard>
  );
}
