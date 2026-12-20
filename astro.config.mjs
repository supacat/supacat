import tailwindcss from "@tailwindcss/vite";
import { wgslVitePlugin } from "@vgpu/wgsl/loader-vite";
import { defineConfig, fontProviders } from "astro/config";
import { browserslistToTargets } from "lightningcss";

export default defineConfig({
  site: "https://supacat.io",
  fonts: [
    {
      provider: fontProviders.google(),
      name: "Geist",
      cssVariable: "--font-geist-sans",
      weights: ["100 900"],
      styles: ["normal"],
    },
    {
      provider: fontProviders.google(),
      name: "Geist Mono",
      cssVariable: "--font-geist-mono",
      weights: ["100 900"],
      styles: ["normal"],
      fallbacks: [
        "ui-monospace",
        "SFMono-Regular",
        "Roboto Mono",
        "Menlo",
        "Monaco",
        "Liberation Mono",
        "DejaVu Sans Mono",
        "Courier New",
        "monospace",
      ],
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
