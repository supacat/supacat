// Check that each configured Google font family has a downloaded file.
import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";

const fontFamilies = ["Geist", "Geist Mono"];
const distDir = resolve(process.cwd(), "dist");
const fontDir = resolve(distDir, "_astro/fonts");
let html;

try {
  html = await readFile(resolve(distDir, "index.html"), "utf8");
} catch {
  console.error("check-fonts: dist/index.html is missing");
  process.exitCode = 1;
}

if (html !== undefined) {
  const files = new Set(await readdir(fontDir).catch(() => []));
  const faces = [...html.matchAll(/@font-face\s*\{([^}]+)\}/g)].map(([, face]) => face);

  for (const family of fontFamilies) {
    const familyPattern = new RegExp(
      `^${family.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}-[a-f0-9]+$`,
      "i",
    );
    const found = faces.some(face => {
      const name = face.match(/font-family\s*:\s*["']?([^;"'}]+)["']?/i)?.[1].trim();
      const src = face.match(/src\s*:\s*([^;}]+)/i)?.[1];
      const file = src?.match(/url\(\s*["']?\/_astro\/fonts\/([^/"' )]+\.woff2)["']?\s*\)/i)?.[1];
      return name && familyPattern.test(name) && files.has(file);
    });

    if (!found) {
      console.error(
        `check-fonts: no ${family} font file in dist; the Google Fonts download failed`,
      );
      process.exitCode = 1;
    }
  }
}
