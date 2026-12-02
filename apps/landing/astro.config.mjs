import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

export default defineConfig({
  // The public address of this site, for canonical links and the sitemap. Set it when building
  // for production, e.g. `SITE_URL=https://example.com pnpm build`.
  site: process.env.SITE_URL || undefined,
  vite: {
    plugins: [tailwindcss()],
  },
});
