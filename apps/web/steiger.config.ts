import fsd from "@feature-sliced/steiger-plugin";
import { defineConfig } from "steiger";

export default defineConfig([
  ...fsd.configs.recommended,
  { ignores: ["**/route-tree-gen.ts"] },
  {
    // This rule asks to merge a slice into its only consumer. The app is still small, so every
    // feature has a single consumer today; they are split out because more screens will use them.
    rules: { "fsd/insignificant-slice": "off" },
  },
]);
