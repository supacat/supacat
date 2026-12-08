// Security checks on a running copy of the site, in a real browser.
//   hsts       Strict-Transport-Security on / with max-age >= 63072000
//   files      source and config files answer 404 (no repo file is served)
//   powered    no x-powered-by header on /
//   thirdparty no request leaves the site's own origin while / loads
//   indexable  / is not marked noindex (header or meta); --staging flips it: / must be noindex
//   redirects  (with --crawl <crawl.json>) every redirect Location stays on the site's own hosts
// --hosts lists every host the crawl visited (zz-probe.<zone> included), or redirects fails on its own hops.
// Usage: node security.mjs <origin> [--crawl crawl.json] [--hosts a,b] [--staging] [--headers-file h.json] [--json out.json]
// Exit 1 when any check fails. No retries.
import { writeFileSync, readFileSync } from "node:fs";
import { chromium } from "playwright-core";

const args = process.argv.slice(2);
const origin = args[0]?.replace(/\/$/, "");
const opt = n => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
if (!origin) {
  console.error(
    "usage: node security.mjs <origin> [--crawl crawl.json] [--hosts a,b] [--json out.json]",
  );
  process.exit(2);
}
const extra = opt("--headers-file") ? JSON.parse(readFileSync(opt("--headers-file"), "utf8")) : {};
const ownHosts = new Set((opt("--hosts") ?? new URL(origin).hostname).split(","));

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

const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || undefined,
  headless: true,
});
const ctx = await browser.newContext({ extraHTTPHeaders: extra });
const page = await ctx.newPage();
const requests = [];
page.on("request", r => requests.push(r.url()));
const res = await page.goto(origin + "/", { waitUntil: "networkidle" });
const head = await res.allHeaders();
const results = [];
const check = (name, ok, detail) => results.push({ name, ok, detail });

const maxAge = +(/max-age=(\d+)/.exec(head["strict-transport-security"] ?? "")?.[1] ?? 0);
check("hsts", maxAge >= 63072000, head["strict-transport-security"] ?? "missing");
check("powered", !head["x-powered-by"], head["x-powered-by"] ?? "absent");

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

// The meta tag is read from the served HTML, not the live DOM, so client-side head updates can't change the answer.
const html = await res.text();
const meta = [...html.matchAll(/<meta[^>]+name=["']robots["'][^>]*>/gi)]
  .map(m => /content=["']([^"']*)/i.exec(m[0])?.[1] ?? "")
  .join(" ");
const robots = [head["x-robots-tag"] ?? "", meta].join(" ");
const noindex = /noindex/i.test(robots);
check(
  "indexable",
  args.includes("--staging") ? noindex : !noindex,
  robots.trim() || "no robots directives",
);

const foreign = requests.filter(
  u => !u.startsWith("data:") && new URL(u).origin !== new URL(origin).origin,
);
check(
  "thirdparty",
  foreign.length === 0,
  foreign.length ? foreign.join(" ") : `${requests.length} requests, all same-origin`,
);

if (opt("--crawl")) {
  const crawl = JSON.parse(readFileSync(opt("--crawl"), "utf8"));
  const bad = [];
  const walk = v => {
    if (Array.isArray(v)) return v.forEach(walk);
    if (v && typeof v === "object") {
      const loc = v.location ?? v.headers?.location;
      if (typeof loc === "string") {
        const base = typeof v.url === "string" ? v.url : origin + "/";
        const h = new URL(loc, base).hostname;
        if (!ownHosts.has(h)) bad.push(`${v.url ?? "?"} -> ${loc}`);
      }
      Object.values(v).forEach(walk);
    }
  };
  walk(crawl);
  check(
    "redirects",
    bad.length === 0,
    bad.length ? bad.slice(0, 5).join(" ") : "all Locations on own hosts",
  );
}

await browser.close();
for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"} ${r.name}: ${r.detail}`);
const failed = results.filter(r => !r.ok).length;
console.log(
  `${failed ? "FAIL" : "PASS"} security ${origin}: ${results.length - failed}/${results.length}`,
);
if (opt("--json"))
  writeFileSync(
    opt("--json"),
    JSON.stringify({ origin, at: new Date().toISOString(), results }, null, 2),
  );
process.exit(failed ? 1 : 0);
