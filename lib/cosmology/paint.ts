const STOPS = [[0, 8, 8, 24], [0.25, 45, 27, 105], [0.5, 126, 58, 190], [0.72, 244, 114, 100], [0.88, 253, 200, 110], [1, 255, 255, 240]] as const;
const SHADES = Array.from({ length: 256 }, (_, i) => {
  const v = i / 255;
  let j = 0;
  while (j < STOPS.length - 2 && STOPS[j + 1][0] < v) j++;
  const [a, b] = [STOPS[j], STOPS[j + 1]];
  const f = (v - a[0]) / (b[0] - a[0]);
  return [1, 2, 3].map((c) => Math.round(a[c] + (b[c] - a[c]) * f));
});
/** Colour for matter `d` times as dense as average, from a tenth to a hundred times, as numbers 0 to 255. */
export const shade = (d: number) => SHADES[Math.round(255 * Math.min(1, Math.max(0, (Math.log10(Math.max(1e-3, d)) + 1) / 3)))];

/** Mean over a square of 2r + 1 cells, on a mesh that wraps round. */
function smear(d: ArrayLike<number>, n: number, r: number): Float32Array {
  const pass = (from: ArrayLike<number>, step: number, row: number) => {
    const out = new Float32Array(n * n);
    for (let j = 0; j < n; j++) {
      const at = (i: number) => from[j * row + ((i + n) % n) * step];
      let s = 0;
      for (let i = -r; i <= r; i++) s += at(i);
      for (let i = 0; i < n; i++) {
        out[j * row + i * step] = s / (2 * r + 1);
        s += at(i + r + 1) - at(i - r);
      }
    }
    return out;
  };
  return pass(pass(d, 1, n), n, 1);
}
/** A flat box as a picture, one pixel (four numbers) for each cell of its mesh. */
export function pictureOf(density: ArrayLike<number>, n: number, side: number): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(4 * n * n);
  // Thin regions have few particles, so they are smoothed more. This hides the grid that the particles started on.
  const fine = smear(density, n, 1);
  const broad = smear(smear(density, n, Math.round(n / side) * 2), n, Math.round(n / side));
  for (let i = 0; i < n * n; i++) {
    const f = Math.min(1, Math.max(0, (Math.min(broad[i], fine[i]) + 0.5) / 1.2));
    const c = shade(1 + Math.max(fine[i] * f + broad[i] * (1 - f), Math.min(fine[i], 0)));
    out[4 * i] = c[0];
    out[4 * i + 1] = c[1];
    out[4 * i + 2] = c[2];
    out[4 * i + 3] = 255;
  }
  return out;
}
