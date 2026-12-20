export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Splits a long name into the two most even lines. */
function toLines(word: string) {
  const parts = word.split(" ");
  if (parts.length < 3) return [word];
  const splits = parts.slice(1).map((_, i) => {
    return [parts.slice(0, i + 1).join(" "), parts.slice(i + 1).join(" ")];
  });
  const longest = (lines: string[]) => Math.max(...lines.map(line => line.length));
  return splits.sort((a, b) => longest(a) - longest(b))[0];
}

/**
 * Returns `count` points inside the letters of `word`, as x, y pairs. They go from left to right, so
 * a particle keeps its side of the screen when the word changes.
 */
export function pointsInWord(word: string, box: Box, fontFamily: string, count: number) {
  const width = Math.max(1, Math.round(box.width));
  const height = Math.max(1, Math.round(box.height));
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  const lines = toLines(word);
  context.font = `700 100px ${fontFamily}`;
  const widest = Math.max(...lines.map(line => context.measureText(line).width));
  const size = Math.min((width / widest) * 100, (height / lines.length) * 1.05);
  const leading = size * 0.92;
  context.font = `700 ${size}px ${fontFamily}`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  for (const [i, line] of lines.entries()) {
    context.fillText(line, width / 2, height / 2 + (i - (lines.length - 1) / 2) * leading);
  }

  const { data } = context.getImageData(0, 0, width, height);
  const inside: number[] = [];
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      if (data[(y * width + x) * 4 + 3] > 127) inside.push(x, y);
    }
  }
  const points = new Float32Array(count * 2);
  const pixels = inside.length / 2;
  for (let i = 0; i < count; i++) {
    const pixel = Math.floor(((i + Math.random()) / count) * pixels);
    points[i * 2] = box.x + inside[pixel * 2] + Math.random();
    points[i * 2 + 1] = box.y + inside[pixel * 2 + 1] + Math.random();
  }
  return points;
}
