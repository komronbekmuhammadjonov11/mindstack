import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AppShell } from "@/widgets/app-shell";

// Focused tasks such as adding or importing cards: no tab bar, a close button instead.
export const Route = createFileRoute("/_focus")({
  component: () => (
    <AppShell tabs={false}>
      <Outlet />
    </AppShell>
  ),
});
