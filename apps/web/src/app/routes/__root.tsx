import { createRootRoute, Outlet } from "@tanstack/react-router";
import { PwaUpdate } from "@/features/update-app";
import { Toaster } from "@/shared/ui/sonner";

export const Route = createRootRoute({ component: RootLayout });

function RootLayout() {
  return (
    <>
      <Outlet />
      <Toaster position="top-center" />
      <PwaUpdate />
    </>
  );
}
