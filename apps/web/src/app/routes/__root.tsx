import { createRootRoute, Outlet } from "@tanstack/react-router";
import { PwaUpdate } from "@/features/update-app";
import { Toaster } from "@/shared/ui/sonner";
import { AppShell } from "@/widgets/app-shell";

export const Route = createRootRoute({ component: RootLayout });

function RootLayout() {
  return (
    <>
      <AppShell>
        <Outlet />
      </AppShell>
      <Toaster position="top-center" />
      <PwaUpdate />
    </>
  );
}
