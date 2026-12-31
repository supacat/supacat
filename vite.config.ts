import { defineConfig } from "vite-plus";

// Lint and format settings for `vp`. Astro reads its own Vite settings from astro.config.mjs.
export default defineConfig({
  lint: {
    categories: { correctness: "error" },
    plugins: ["typescript", "oxc"],
  },
  fmt: {
    ignorePatterns: ["*.{md,mdx}", "*.astro"],
    printWidth: 100,
    tabWidth: 2,
    useTabs: false,
    semi: true,
    singleQuote: false,
    trailingComma: "all",
    bracketSpacing: true,
    arrowParens: "avoid",
    sortImports: {
      groups: [
        ["side_effect"],
        ["value-builtin", "type-builtin"],
        ["value-external", "type-external"],
        ["value-internal", "type-internal"],
      ],
      newlinesBetween: false,
    },
    sortTailwindcss: {
      stylesheet: "./src/styles/globals.css",
      functions: ["cn", "cva"],
    },
  },
});
