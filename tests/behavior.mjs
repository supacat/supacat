// Behavior checks on one page, in real Chrome:
//   theme     toggle with the header button, check the page switched, reload, and count frames drawn
//             without the stored theme's class
//   storage   localStorage throws and the OS prefers dark: the page still ends dark
//   reduced   prefers-reduced-motion: opacity of the three reveal wrappers on the first frame
//   nojs      JavaScript disabled: opacity of the three reveal wrappers
//   notfound  status of /nope
//   scripts   external <script src> elements and script-type network requests on the page
// Usage: node behavior.mjs <url> [--json out.json]
// Exit 1 when any check fails. CHROME_CHANNEL=chrome uses the installed Chrome instead of Playwright's Chromium.
import { writeFileSync } from "node:fs";
import { chromium } from "playwright-core";

const url = process.argv[2];
const jsonOut = process.argv.includes("--json")
  ? process.argv[process.argv.indexOf("--json") + 1]
  : null;
if (!url) {
  console.error("usage: node behavior.mjs <url>");
  process.exit(2);
}

const PROBE = () => {
  const log = (window.__probe = { frames: [], paints: [] });
  const cls = () => (document.documentElement?.className ?? "").replace(/geist\S+/g, "").trim();
  new PerformanceObserver(l =>
    l.getEntries().forEach(e => log.paints.push({ name: e.name, t: e.startTime })),
  ).observe({ type: "paint", buffered: true });
  const frame = () => {
    const wrappers = [...document.querySelectorAll("main > div > div")].slice(0, 3);
    if (document.body)
      log.frames.push({
        t: performance.now(),
        cls: cls(),
        opacity: wrappers.map(w => +getComputedStyle(w).opacity),
        bg: getComputedStyle(document.body).backgroundColor,
        label: document.querySelector("header button")?.getAttribute("aria-label") ?? null,
      });
    if (log.frames.length < 300) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
};
const settle = async page => {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1200);
  await page.waitForFunction(() => document.getAnimations().every(a => a.playState !== "running"));
};

const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || undefined,
  headless: true,
});
const report = { url, checkedAt: new Date().toISOString(), checks: {} };
const fail = [];

// Theme: light OS + two clicks = stored dark; dark OS + one click = stored light.
for (const [pref, clicks, expect] of [
  ["light", 2, "dark"],
  ["dark", 1, "light"],
]) {
  const ctx = await browser.newContext({
    viewport: { width: 768, height: 800 },
    colorScheme: pref,
  });
  await ctx.addInitScript(PROBE);
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: "load" });
  await settle(page);
  for (let i = 0; i < clicks; i++) {
    await page.click("header button");
    await page.waitForTimeout(200);
  }
  const stored = await page.evaluate(() => localStorage.getItem("theme"));
  const appliedBeforeReload = await page.evaluate(
    t => document.documentElement.classList.contains(t),
    expect,
  );
  await page.reload({ waitUntil: "load" });
  await settle(page);
  const probe = await page.evaluate(() => window.__probe);
  const wrong = probe.frames.filter(f => !f.cls.split(" ").includes(expect)).length;
  const r = {
    stored,
    expect,
    appliedBeforeReload,
    frames: probe.frames.length,
    framesWithoutExpectedClass: wrong,
    firstFrameClass: probe.frames[0]?.cls,
    firstFrameLabel: probe.frames[0]?.label,
    settledLabel: probe.frames.at(-1)?.label,
  };
  report.checks[`theme ${pref}->${expect}`] = r;
  if (stored !== expect || !appliedBeforeReload || wrong > 0 || r.frames === 0)
    fail.push(`theme ${pref}->${expect}`);
  await ctx.close();
}

// Reduced motion: content visible on the first frame.
{
  const ctx = await browser.newContext({
    viewport: { width: 768, height: 800 },
    reducedMotion: "reduce",
  });
  await ctx.addInitScript(PROBE);
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: "load" });
  await settle(page);
  const probe = await page.evaluate(() => window.__probe);
  const frames = probe.frames.filter(f => f.opacity.length === 3);
  const r = {
    frames: frames.length,
    firstFrameOpacity: frames[0]?.opacity,
    minOpacityAnyFrame: Math.min(...frames.flatMap(f => f.opacity)),
    settledOpacity: frames.at(-1)?.opacity,
  };
  report.checks.reduced = r;
  if (!frames.length || r.minOpacityAnyFrame !== 1) fail.push("reduced");
  await ctx.close();
}

// Storage blocked (site data blocked, private modes): a dark OS preference still gives the dark theme.
{
  const ctx = await browser.newContext({
    viewport: { width: 768, height: 800 },
    colorScheme: "dark",
  });
  await ctx.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("blocked", "SecurityError");
      },
    }),
  );
  await ctx.addInitScript(PROBE);
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: "load" });
  await settle(page);
  const probe = await page.evaluate(() => window.__probe);
  const r = {
    firstFrameClass: probe.frames[0]?.cls,
    settledClass: probe.frames.at(-1)?.cls,
    framesWithoutDark: probe.frames.filter(f => !f.cls.split(" ").includes("dark")).length,
    settledLabel: probe.frames.at(-1)?.label,
  };
  report.checks.storageBlocked = r;
  if (!r.settledClass?.split(" ").includes("dark")) fail.push("storageBlocked");
  await ctx.close();
}

// No JavaScript: content visible.
{
  const ctx = await browser.newContext({
    viewport: { width: 768, height: 800 },
    javaScriptEnabled: false,
  });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: "load" });
  await page.waitForTimeout(1500);
  const opacity = await page.evaluate(() =>
    [...document.querySelectorAll("main > div > div")]
      .slice(0, 3)
      .map(w => +getComputedStyle(w).opacity),
  );
  report.checks.nojs = { opacity };
  if (opacity.length !== 3 || opacity.some(o => o !== 1)) fail.push("nojs");
  await ctx.close();
}

// /nope is a real 404, and the page loads no external script.
{
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const scriptRequests = [];
  page.on("request", r => {
    if (r.resourceType() === "script") scriptRequests.push(r.url());
  });
  await page.goto(url, { waitUntil: "networkidle" });
  const scriptSrc = await page.evaluate(() =>
    [...document.querySelectorAll("script[src]")].map(s => s.src),
  );
  const nope = await page.goto(new URL("/nope", url).href, { waitUntil: "load" });
  report.checks.notfound = { status: nope.status() };
  report.checks.scripts = { scriptSrc, scriptRequests };
  if (nope.status() !== 404) fail.push("notfound");
  if (scriptSrc.length || scriptRequests.length) fail.push("scripts");
  await ctx.close();
}

await browser.close();
report.fail = fail;
for (const [k, v] of Object.entries(report.checks))
  console.log(`${fail.includes(k) ? "FAIL" : "ok  "} ${k.padEnd(18)} ${JSON.stringify(v)}`);
console.log(
  fail.length
    ? `RESULT FAIL: ${fail.join(", ")}`
    : "RESULT PASS: theme x2, storage blocked, reduced motion, no JS, /nope 404, 0 external scripts",
);
if (jsonOut) writeFileSync(jsonOut, JSON.stringify(report, null, 2));
process.exit(fail.length ? 1 : 0);
