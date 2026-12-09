// Behavior checks on the home page, in a real browser:
//   theme      from each OS preference, the header button switches the page's class at once, the choice is
//              stored, and after a reload every frame carries the stored class and never the other one
//   storage    localStorage throws and the OS prefers dark: dark from the first frame, and the button still
//              switches the page
//   reduced    prefers-reduced-motion: every .reveal block is fully visible on every frame and runs no animation
//   nojs       JavaScript off: every .reveal block is fully visible
//   notfound   /nope answers 404 with the site's 404 page
//   scripts    no <script src> element and no script request
//   pageerror  no uncaught error on any page above
// Usage: node tests/behavior.mjs <url>
// Exit 1 when any check fails. CHROME_CHANNEL=chrome uses the installed Chrome instead of Playwright's Chromium.
import { chromium } from "playwright-core";

const url = process.argv[2];
if (!url) {
  console.error("usage: node tests/behavior.mjs <url>");
  process.exit(2);
}

const PROBE = () => {
  const log = (window.__probe = { frames: [] });
  const frame = () => {
    if (document.body)
      log.frames.push({
        cls: document.documentElement.className,
        opacity: [...document.querySelectorAll(".reveal")].map(w => +getComputedStyle(w).opacity),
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
const has = (cls, c) => (cls ?? "").split(" ").includes(c);
const htmlClass = page => page.evaluate(() => document.documentElement.className);

const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || undefined,
  headless: true,
});
const checks = {};
const fail = [];
const errors = [];
const open = async (options, init = []) => {
  const ctx = await browser.newContext({ viewport: { width: 768, height: 800 }, ...options });
  for (const script of init) await ctx.addInitScript(script);
  const page = await ctx.newPage();
  page.on("pageerror", e => errors.push(e.message));
  return { ctx, page };
};

// Theme: light OS + two clicks ends dark; dark OS + one click ends light.
for (const [pref, clicks, expect] of [
  ["light", 2, "dark"],
  ["dark", 1, "light"],
]) {
  const { ctx, page } = await open({ colorScheme: pref }, [PROBE]);
  await page.goto(url, { waitUntil: "load" });
  await settle(page);
  const before = await htmlClass(page);
  for (let i = 0; i < clicks; i++) {
    await page.click("header button");
    await page.waitForTimeout(200);
  }
  const after = await htmlClass(page);
  const stored = await page.evaluate(() => localStorage.getItem("theme"));
  await page.reload({ waitUntil: "load" });
  await settle(page);
  const { frames } = await page.evaluate(() => window.__probe);
  const wrong = frames.filter(f => !has(f.cls, expect) || has(f.cls, pref)).length;
  const r = { before, after, stored, frames: frames.length, framesWrong: wrong };
  checks[`theme ${pref}->${expect}`] = r;
  const ok =
    has(before, pref) &&
    !has(before, expect) &&
    has(after, expect) &&
    !has(after, pref) &&
    stored === expect &&
    frames.length > 0 &&
    wrong === 0;
  if (!ok) fail.push(`theme ${pref}->${expect}`);
  await ctx.close();
}

// Storage blocked (site data blocked, some private modes): a dark OS preference gives dark from the first frame,
// and the button still switches the page.
{
  const blocked = () =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("blocked", "SecurityError");
      },
    });
  const { ctx, page } = await open({ colorScheme: "dark" }, [blocked, PROBE]);
  await page.goto(url, { waitUntil: "load" });
  await settle(page);
  const { frames } = await page.evaluate(() => window.__probe);
  await page.click("header button");
  await page.waitForTimeout(200);
  const afterClick = await htmlClass(page);
  const r = {
    frames: frames.length,
    framesWithoutDark: frames.filter(f => !has(f.cls, "dark")).length,
    afterClick,
  };
  checks.storage = r;
  if (!frames.length || r.framesWithoutDark || !has(afterClick, "light") || has(afterClick, "dark"))
    fail.push("storage");
  await ctx.close();
}

// Reduced motion: content visible on every frame, no animation on the reveal blocks.
{
  const { ctx, page } = await open({ reducedMotion: "reduce" }, [PROBE]);
  await page.goto(url, { waitUntil: "load" });
  await settle(page);
  const { frames } = await page.evaluate(() => window.__probe);
  const shown = frames.filter(f => f.opacity.length >= 3);
  const animated = await page.evaluate(
    () =>
      [...document.querySelectorAll(".reveal")].filter(
        w => getComputedStyle(w).animationName !== "none",
      ).length,
  );
  const r = {
    frames: shown.length,
    minOpacityAnyFrame: Math.min(...shown.flatMap(f => f.opacity)),
    animated,
  };
  checks.reduced = r;
  if (!shown.length || r.minOpacityAnyFrame !== 1 || animated) fail.push("reduced");
  await ctx.close();
}

// No JavaScript: content visible.
{
  const { ctx, page } = await open({ javaScriptEnabled: false });
  await page.goto(url, { waitUntil: "load" });
  await page.waitForTimeout(1500);
  const opacity = await page.evaluate(() =>
    [...document.querySelectorAll(".reveal")].map(w => +getComputedStyle(w).opacity),
  );
  checks.nojs = { opacity };
  if (opacity.length < 3 || opacity.some(o => o !== 1)) fail.push("nojs");
  await ctx.close();
}

// /nope is the site's 404 page with a 404 status, and the home page loads no script file.
{
  const { ctx, page } = await open({});
  const scriptRequests = [];
  page.on("request", r => {
    if (r.resourceType() === "script") scriptRequests.push(r.url());
  });
  await page.goto(url, { waitUntil: "networkidle" });
  const scriptSrc = await page.evaluate(() =>
    [...document.querySelectorAll("script[src]")].map(s => s.src),
  );
  // Chrome refuses to show an empty 404 body, so a failed navigation counts as a missing 404 page.
  const nope = await page
    .goto(new URL("/nope", url).href, { waitUntil: "load" })
    .catch(e => ({ status: () => e.message.split("\n")[0] }));
  const heading = await page
    .evaluate(() => document.querySelector("h1")?.textContent?.trim())
    .catch(() => null);
  checks.notfound = { status: nope.status(), heading };
  checks.scripts = { scriptSrc, scriptRequests };
  if (nope.status() !== 404 || heading !== "404: Page Not Found") fail.push("notfound");
  if (scriptSrc.length || scriptRequests.length) fail.push("scripts");
  await ctx.close();
}

await browser.close();
checks.pageerror = { errors };
if (errors.length) fail.push("pageerror");
for (const [k, v] of Object.entries(checks))
  console.log(`${fail.includes(k) ? "FAIL" : "ok  "} ${k.padEnd(18)} ${JSON.stringify(v)}`);
console.log(
  fail.length
    ? `RESULT FAIL: ${fail.join(", ")}`
    : "RESULT PASS: theme x2, storage blocked, reduced motion, no JS, 404 page, 0 scripts, 0 page errors",
);
process.exit(fail.length ? 1 : 0);
