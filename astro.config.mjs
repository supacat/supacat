import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import { browserslistToTargets } from "lightningcss";

export default defineConfig({
  site: "https://supacat.io",
  vite: {
    plugins: [tailwindcss()],
    css: {
      transformer: "lightningcss",
      lightningcss: {
        // Oldest browsers the CSS supports; lightningcss lowers newer syntax such as oklch() for them.
        targets: browserslistToTargets(["chrome 111", "edge 111", "firefox 111", "safari 16.4"]),
      },
    },
    build: { cssMinify: "lightningcss" },
  },
});
