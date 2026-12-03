import { fileURLToPath } from "node:url";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    // The router plugin must come before react().
    tanstackRouter({
      target: "react",
      autoCodeSplitting: true,
      routesDirectory: "./src/app/routes",
      generatedRouteTree: "./src/app/route-tree-gen.ts",
    }),
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
    VitePWA({
      // New versions install only with the user's consent, so the page never reloads mid-review.
      registerType: "prompt",
      includeAssets: ["favicon.ico", "apple-touch-icon-180x180.png", "logo.svg"],
      manifest: {
        name: "Mindstack",
        short_name: "Mindstack",
        description: "Takrorlash orqali eslab qolish uchun flash kartalar",
        lang: "uz",
        display: "standalone",
        orientation: "portrait",
        start_url: "/",
        theme_color: "#fbfbfe",
        background_color: "#fbfbfe",
        icons: [
          { src: "pwa-64x64.png", sizes: "64x64", type: "image/png" },
          { src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "pwa-512x512.png", sizes: "512x512", type: "image/png" },
          {
            src: "maskable-icon-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,ico,woff2}"],
        // SPA: when offline, any route serves the app shell.
        navigateFallback: "/index.html",
        // API links (e.g. a sign-in redirect) must reach the server, not the app shell.
        navigateFallbackDenylist: [/^\/api\//],
        // Take control of the page right after the first install. Without this, code that is
        // loaded on demand (dialogs, other languages) fails offline until the next reload.
        clientsClaim: true,
      },
    }),
  ],
  server: {
    // In development the API runs separately; proxying keeps it on the same origin, so the
    // refresh-token cookie works without cross-site settings.
    proxy: { "/api": "http://localhost:3000" },
  },
  preview: {
    proxy: { "/api": "http://localhost:3000" },
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
