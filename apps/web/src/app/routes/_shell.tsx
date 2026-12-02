import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AppShell } from "@/widgets/app-shell";

// Pages with navigation. The study screen sits outside this layout so it can use the full screen.
export const Route = createFileRoute("/_shell")({
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
});
