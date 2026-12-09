// Security checks on a running copy of the site, in a real browser. Run it against a local server or a
// staging host only: the files probe looks like a scanner to a production host's bot defenses.
//   home        / answers 200
//   hsts        Strict-Transport-Security on / with max-age >= 63072000
//   powered     no x-powered-by header on /
//   indexable   / is not kept out of search: no noindex or none in X-Robots-Tag or in a robots or
//               googlebot meta tag
//   thirdparty  every request made while / loads stays on the site's own origin
//   files       source and config files answer 404
// Usage: node tests/security.mjs <origin>
// Exit 1 when any check fails. CHROME_CHANNEL=chrome uses the installed Chrome instead of Playwright's Chromium.
import { chromium } from "playwright-core";

const origin = process.argv[2]?.replace(/\/$/, "");
if (!origin) {
  console.error("usage: node tests/security.mjs <origin>");
  process.exit(2);
}
const FILES = [
  "/.env",
  "/.dev.vars",
  "/.git/config",
  "/.git/HEAD",
  "/package.json",
  "/bun.lock",
  "/wrangler.jsonc",
  "/vercel.json",
  "/astro.config.mjs",
  "/tsconfig.json",
  "/src/pages/index.astro",
  "/node_modules/.package-lock.json",
];
const SHUT = /noindex|\bnone\b/i;

const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || undefined,
  headless: true,
});
const page = await (await browser.newContext()).newPage();
const requests = [];
const record = r => requests.push(r.url());
page.on("request", record);
const res = await page.goto(origin + "/", { waitUntil: "networkidle" });
page.off("request", record);
const head = await res.allHeaders();
const results = [];
const check = (name, ok, detail) => results.push({ name, ok, detail });

check("home", res.status() === 200, `status ${res.status()}`);

const maxAge = +(/max-age=(\d+)/.exec(head["strict-transport-security"] ?? "")?.[1] ?? 0);
check("hsts", maxAge >= 63072000, head["strict-transport-security"] ?? "missing");
check("powered", !head["x-powered-by"], head["x-powered-by"] ?? "absent");

// The meta tags are read from the served HTML, parsed by the browser, so script changes to <head> can't hide them.
const meta = await page.evaluate(
  html =>
    [
      ...new DOMParser()
        .parseFromString(html, "text/html")
        .querySelectorAll('meta[name="robots" i], meta[name="googlebot" i]'),
    ].map(m => `${m.getAttribute("name")}=${m.getAttribute("content") ?? ""}`),
  await res.text(),
);
const robots = [head["x-robots-tag"] ? `x-robots-tag=${head["x-robots-tag"]}` : "", ...meta]
  .filter(Boolean)
  .join(" ");
check("indexable", !SHUT.test(robots), robots || "no robots directives");

const foreign = requests.filter(
  u => !u.startsWith("data:") && new URL(u).origin !== new URL(origin).origin,
);
check(
  "thirdparty",
  foreign.length === 0,
  foreign.length ? foreign.join(" ") : `${requests.length} requests, all same-origin`,
);

const fileStatus = await page.evaluate(
  async ({ o, files }) => {
    const out = {};
    for (const f of files)
      out[f] = (await fetch(o + f, { cache: "no-store", redirect: "manual" })).status;
    return out;
  },
  { o: origin, files: FILES },
);
const served = Object.entries(fileStatus).filter(([, s]) => s !== 404);
check(
  "files",
  served.length === 0,
  served.length ? served.map(([f, s]) => `${f}=${s}`).join(" ") : `${FILES.length} paths 404`,
);

await browser.close();
for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"} ${r.name}: ${r.detail}`);
const failed = results.filter(r => !r.ok).length;
console.log(
  `${failed ? "FAIL" : "PASS"} security ${origin}: ${results.length - failed}/${results.length}`,
);
process.exit(failed ? 1 : 0);
