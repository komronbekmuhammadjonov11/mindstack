import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AppShell } from "@/widgets/app-shell";

// Top-level screens, with the tab bar.
export const Route = createFileRoute("/_shell")({
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
});
