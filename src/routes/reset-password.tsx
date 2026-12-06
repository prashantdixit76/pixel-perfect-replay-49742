import { createFileRoute } from "@tanstack/react-router";
import { DemoRecovery } from "@/features/owner/auth";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/reset-password")({
  validateSearch: (search: Record<string, unknown>): { token?: string } =>
    typeof search["token"] === "string" ? { token: search["token"] } : {},
  head: () =>
    pageHead(
      "Demo Account Recovery",
      "Set up or reset a regular NWP demo account password using an owner-issued invitation.",
    ),
  component: RecoveryPage,
});
function RecoveryPage() {
  const { token } = Route.useSearch();
  return <DemoRecovery token={token ?? ""} />;
}
