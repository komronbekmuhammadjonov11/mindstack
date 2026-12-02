import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Test files end in `-test.ts`, following the project's kebab-case file naming.
    include: ["src/**/*-test.ts"],
  },
});
