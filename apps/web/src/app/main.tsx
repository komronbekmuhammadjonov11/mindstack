import { createRouter, RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { initSession } from "@/entities/session";
import { initI18n } from "@/shared/i18n";
import { initTheme } from "@/shared/theme";
import { initSync } from "./init-sync";
import { routeTree } from "./route-tree-gen";
import "./styles.css";

initTheme();

const router = createRouter({
  routeTree,
  // Preload a route's code when its link is hovered, so navigation feels instant.
  defaultPreload: "intent",
  scrollRestoration: true,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

const root = document.getElementById("root");
if (!root) throw new Error("#root element not found");

// Translations must be ready before the first render, otherwise the UI flashes raw keys.
await initI18n();
initSession();
initSync();

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
