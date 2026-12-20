import { clock, compute, draw, frameLoop, init, storage, surface } from "vgpu";
import drawShader from "./draw.wgsl";
import simulateShader from "./simulate.wgsl";

export type Rgb = readonly [number, number, number];

interface Options {
  count: number;
  homes: Float32Array<ArrayBuffer>;
  drift: number;
  color: Rgb;
  background: Rgb;
}

const FAR_AWAY = [-9999, -9999] as const;

/** Runs the particles on the GPU. Rejects when the browser has no usable WebGPU device. */
export async function startParticles(canvas: HTMLCanvasElement, options: Options) {
  const { count } = options;
  const gpu = await init();
  const screen = surface(gpu, canvas, { dpr: [1, 2] });
  const homes = storage(gpu, count * 8, "read");
  homes.write(options.homes);

  const start = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    start[i * 4] = options.homes[i * 2] + (Math.random() - 0.2) * options.drift;
    start[i * 4 + 1] = options.homes[i * 2 + 1] - (Math.random() - 0.3) * options.drift;
  }
  const particles = storage(gpu, start.byteLength, "read-write");
  particles.write(start);

  const simulate = compute(gpu, simulateShader, {
    set: {
      params: { pointer: FAR_AWAY, delta: 0, time: 0, reach: 90 },
      homes,
      particles,
    },
  });
  const dots = draw(gpu, {
    shader: drawShader,
    vertices: 6,
    instances: count,
    blend: "alpha",
    set: {
      view: {
        color: [...options.color, 0],
        size: [1, 1],
        time: 0,
        grain: screen.dpr > 1 ? 0.7 : 0.95,
        drift: options.drift,
      },
      particles,
    },
  });
  await Promise.all([simulate.compile(), dots.compile(screen)]);

  let background = options.background;
  let target = options.color;
  let color = options.color;
  let opacity = 0;
  let paused = false;
  let time = 0;
  const gpuClock = clock(gpu);
  const render = () =>
    frameLoop(gpu, frame => {
      // A long gap, such as a hidden tab, would make the springs overshoot.
      const delta = Math.min(gpuClock.deltaTime, 1 / 30);
      if (!paused) time += delta;
      const blend = 1 - Math.exp(-delta * 6);
      color = color.map((value, i) => value + (target[i] - value) * blend) as unknown as Rgb;
      opacity += (0.8 - opacity) * (1 - Math.exp(-delta * 3));
      simulate.set({ params: { delta: paused ? 0 : delta, time } });
      dots.set({
        view: { color: [...color, opacity], size: [canvas.clientWidth, canvas.clientHeight], time },
      });
      frame.computePass(pass => pass.dispatch(simulate, Math.ceil(count / 64)));
      frame.pass({ target: screen, clear: [...background, 1] }, dots);
    });
  let loop: ReturnType<typeof render> | undefined = render();

  return {
    lost: gpu.lost,
    setHomes(points: Float32Array<ArrayBuffer>, drift: number) {
      homes.write(points);
      dots.set({ view: { drift } });
    },
    setColors(next: Rgb, nextBackground: Rgb) {
      target = next;
      background = nextBackground;
    },
    setPointer(point: readonly [number, number] = FAR_AWAY) {
      simulate.set({ params: { pointer: point } });
    },
    setPaused(value: boolean) {
      paused = value;
    },
    setVisible(visible: boolean) {
      if (visible) loop ??= render();
      else {
        loop?.stop();
        loop = undefined;
      }
    },
  };
}
