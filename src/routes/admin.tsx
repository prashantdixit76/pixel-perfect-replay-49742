import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { OwnerShell } from "@/features/owner/shell";
import { ownerService } from "@/features/owner/services";
import { demoAuthService } from "@/features/workspace/services";
export const Route = createFileRoute("/admin")({
  ssr: false,
  beforeLoad: ({ location }) => {
    if (location.pathname === "/admin" || location.pathname === "/admin/") return;
    if (!ownerService.loadSession()) {
      if (demoAuthService.load()) throw redirect({ to: "/", replace: true });
      throw redirect({ to: "/admin", replace: true });
    }
  },
  component: OwnerLayout,
});
function OwnerLayout() {
  return (
    <OwnerShell>
      <Outlet />
    </OwnerShell>
  );
}
