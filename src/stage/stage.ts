import type { Rgb, startParticles } from "./particles";
import { pointsInWord, type Box } from "./shape";

const HOME = "Supacat";

const canvas = document.querySelector<HTMLCanvasElement>("[data-stage]")!;
const still = document.querySelector<HTMLCanvasElement>("[data-still]")!;
const title = document.querySelector<HTMLElement>("[data-word]")!;
const list = document.querySelector<HTMLElement>("[data-projects]")!;
const pause = document.querySelector<HTMLButtonElement>("[data-pause]")!;
const rows = [...list.querySelectorAll<HTMLAnchorElement>("a")];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const touch = matchMedia("(hover: none)");

let word = HOME;
let accent: string | undefined;
let particles: Awaited<ReturnType<typeof startParticles>> | undefined;

const probe = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true })!;

/** Reads any CSS colour as sRGB numbers from 0 to 1. */
function toRgb(color: string): Rgb {
  probe.fillStyle = color;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}

function colors() {
  const { color, backgroundColor } = getComputedStyle(document.body);
  const dark = document.documentElement.classList.contains("dark");
  const tint = accent && (dark ? `color-mix(in oklab, ${accent}, white 25%)` : accent);
  return { ink: toRgb(tint ?? color), background: toRgb(backgroundColor) };
}

/** Where the word sits on the canvas, in CSS pixels. */
function wordBox(): Box {
  const frame = canvas.getBoundingClientRect();
  const { x, y, width, height } = title.getBoundingClientRect();
  return { x: x - frame.x, y: y - frame.y, width, height };
}

function homes(count: number) {
  return pointsInWord(word, wordBox(), getComputedStyle(title).fontFamily, count);
}

const drift = () => Math.min(canvas.clientWidth * 0.32, 460);
const particleCount = () =>
  Math.round(Math.min(Math.max((canvas.clientWidth * canvas.clientHeight) / 6, 40_000), 160_000));

/** One static picture of the word, for reduced motion and for browsers without WebGPU. */
function drawStill() {
  const ratio = Math.min(devicePixelRatio, 2);
  still.width = canvas.clientWidth * ratio;
  still.height = canvas.clientHeight * ratio;
  const context = still.getContext("2d")!;
  const { ink } = colors();
  context.scale(ratio, ratio);
  context.fillStyle = `rgb(${ink.map(value => value * 255).join(" ")} / 0.45)`;
  const points = homes(Math.round(particleCount() / 2));
  for (let i = 0; i < points.length; i += 2) {
    const travel = Math.random() < 0.6 ? Math.random() ** 7 * drift() : 0;
    context.fillRect(
      points[i] + travel,
      points[i + 1] - travel * (0.2 + Math.random() * 0.4),
      1,
      1,
    );
  }
}

function paintColors() {
  if (!particles) return drawStill();
  const { ink, background } = colors();
  particles.setColors(ink, background);
}

let count = 0;
function paintWord() {
  if (particles) particles.setHomes(homes(count), drift());
  paintColors();
}

function show(row?: HTMLAnchorElement) {
  const next = row?.dataset.title ?? HOME;
  if (next === word) return;
  word = next;
  accent = row?.dataset.color;
  for (const other of rows) other.toggleAttribute("data-current", other === row);
  paintWord();
}

function useStill() {
  particles = undefined;
  pause.hidden = true;
  canvas.style.visibility = "hidden";
  still.hidden = false;
  drawStill();
}

async function start() {
  await document.fonts.load(`700 100px ${getComputedStyle(title).fontFamily}`);
  if (reduced.matches || !("gpu" in navigator)) return useStill();
  const { startParticles } = await import("./particles");
  count = particleCount();
  const { ink, background } = colors();
  particles = await startParticles(canvas, {
    count,
    homes: homes(count),
    drift: drift(),
    color: ink,
    background,
  });
  pause.hidden = false;
  void particles.lost.then(useStill);
  new IntersectionObserver(([entry]) => particles?.setVisible(entry.isIntersecting)).observe(
    canvas,
  );
}

let leaving = 0;
const enter = (event: Event) => {
  const row = (event.target as Element).closest("a");
  if (!row || (event instanceof PointerEvent && event.pointerType === "touch")) return;
  clearTimeout(leaving);
  show(row);
};
const leave = () => {
  clearTimeout(leaving);
  leaving = window.setTimeout(show, 250);
};
list.addEventListener("pointerover", enter);
list.addEventListener("focusin", enter);
list.addEventListener("pointerleave", leave);
list.addEventListener("focusout", leave);

// Without a pointer, scrolling through the list puts each project on the stage in turn.
addEventListener(
  "scroll",
  () => {
    if (!touch.matches) return;
    const firstRowTop = rows[0].getBoundingClientRect().top + scrollY;
    const start = Math.max(firstRowTop - innerHeight * 0.75, 40);
    const end = document.documentElement.scrollHeight - innerHeight;
    const progress = (scrollY - start) / (end - start);
    show(rows[Math.min(Math.floor(progress * rows.length), rows.length - 1)]);
  },
  { passive: true },
);

addEventListener("pointermove", event => {
  if (event.pointerType === "touch") return;
  const frame = canvas.getBoundingClientRect();
  particles?.setPointer([event.clientX - frame.x, event.clientY - frame.y]);
});
document.documentElement.addEventListener("pointerleave", () => particles?.setPointer());

pause.addEventListener("click", () => {
  const paused = pause.getAttribute("aria-pressed") !== "true";
  pause.setAttribute("aria-pressed", String(paused));
  particles?.setPaused(paused);
});

new ResizeObserver(() => {
  if (!still.hidden || particles) paintWord();
}).observe(canvas);
new MutationObserver(() => {
  if (!still.hidden || particles) paintColors();
}).observe(document.documentElement, { attributeFilter: ["class"] });

start()
  .catch(useStill)
  .finally(() => title.setAttribute("data-drawn", ""));
