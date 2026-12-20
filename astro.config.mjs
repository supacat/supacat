import tailwindcss from "@tailwindcss/vite";
import { wgslVitePlugin } from "@vgpu/wgsl/loader-vite";
import { defineConfig, fontProviders } from "astro/config";
import { browserslistToTargets } from "lightningcss";

export default defineConfig({
  site: "https://supacat.io",
  fonts: [
    {
      provider: fontProviders.google(),
      name: "Inter",
      cssVariable: "--font-inter",
      weights: ["100 900"],
      styles: ["normal"],
    },
  ],
  vite: {
    plugins: [tailwindcss(), wgslVitePlugin({ minify: true })],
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
