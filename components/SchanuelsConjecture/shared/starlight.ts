import type { View } from '@/lib/complex/portrait';
import type { Stars } from '@/lib/schanuel/sky';

/** One color for each degree, from the fractions up. */
export const DEGREE_INKS = ['#f8fafc', '#f8fafc', '#38bdf8', '#34d399', '#fde047', '#fb923c', '#fb7185', '#e879f9', '#a78bfa'] as const;
const RGB = DEGREE_INKS.map((h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16)));

/** Largest coefficient of each star's polynomial. */
export function heights(s: Stars): Uint8Array {
  const n = s.degree + 1;
  const each = new Uint8Array(s.solved);
  for (let k = 0; k < s.solved; k++) {
    let h = 0;
    for (let j = 0; j < n; j++) h = Math.max(h, Math.abs(s.polys[k * n + j]));
    each[k] = h;
  }
  return Uint8Array.from(s.of, (id) => each[id]);
}

/**
 * Paint the stars into a picture of w by h pixels. A star is larger when its polynomial is simpler, and light adds
 * up, so that crowds glow. Returns how many stars are in view.
 */
export function paintStars(canvas: HTMLCanvasElement, layers: readonly { stars: Stars; size: Uint8Array }[], view: View, dpr: number): number {
  const { width: w, height: h } = canvas;
  const ctx = canvas.getContext('2d');
  if (!ctx || !w || !h) return 0;
  const light = new Float32Array(w * h * 3);
  const unit = w / (2 * view.half);
  let inView = 0;
  // A small picture has fewer pixels for the same stars, so its faint stars are fainter.
  const faint = Math.min(1, Math.max(0.3, w / (1000 * dpr)));
  for (const { stars, size } of layers) {
    const [r, g, b] = RGB[stars.degree];
    for (let k = 0; k < stars.count; k++) {
      const x = w / 2 + (stars.at[2 * k] - view.re) * unit;
      const y = h / 2 - (stars.at[2 * k + 1] - view.im) * unit;
      const plain = size[k] ** 1.1 * stars.degree;
      const radius = Math.max(0.75 * dpr, Math.min(15 * dpr, (0.075 * unit) / plain));
      const strength = radius <= 0.75 * dpr ? 0.9 * faint : 0.9;
      if (x < -radius || y < -radius || x >= w + radius || y >= h + radius) continue;
      if (x >= 0 && y >= 0 && x < w && y < h) inView++;
      const [x0, x1, y0, y1] = [Math.max(0, Math.floor(x - radius)), Math.min(w - 1, Math.ceil(x + radius)), Math.max(0, Math.floor(y - radius)), Math.min(h - 1, Math.ceil(y + radius))];
      for (let py = y0; py <= y1; py++) {
        for (let px = x0; px <= x1; px++) {
          const d = ((px + 0.5 - x) ** 2 + (py + 0.5 - y) ** 2) / (radius * radius);
          if (d >= 1) continue;
          const glow = (1 - d) ** 1.5 * strength;
          const at = 3 * (py * w + px);
          light[at] += r * glow;
          light[at + 1] += g * glow;
          light[at + 2] += b * glow;
        }
      }
    }
  }
  const image = ctx.createImageData(w, h);
  for (let k = 0; k < w * h; k++) {
    for (let c = 0; c < 3; c++) image.data[4 * k + c] = 10 + 245 * (1 - Math.exp(-light[3 * k + c] / 190)) + (c === 2 ? 8 : 0);
    image.data[4 * k + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return inView;
}
