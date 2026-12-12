// Fail when Astro cannot download the Google Fonts files.
import { readdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const fontDir = resolve(process.cwd(), 'dist/_astro/fonts');
const hasWoff2 = await readdir(fontDir).then(
  (files) => files.some((file) => file.endsWith('.woff2')),
  () => false,
);

if (!hasWoff2) {
  console.error('check-fonts: no .woff2 in dist/_astro/fonts; the Google Fonts download failed');
  process.exitCode = 1;
}
