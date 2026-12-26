/** Pictures drawn by hand: strokes of a pen in a unit square, turned into grey values. */
export type Stroke = readonly (readonly [number, number])[];

/** 1 on the ink and 0 off it, softened over one cell. Row 0 is the top. */
export function inked(strokes: readonly Stroke[], n: number, width: number): Float64Array {
  const out = new Float64Array(n * n);
  for (const s of strokes)
    for (let k = 0; k < Math.max(1, s.length - 1); k++) {
      const [[ax, ay], [bx, by]] = [s[k], s[Math.min(k + 1, s.length - 1)]];
      const [vx, vy] = [bx - ax, by - ay];
      const len = vx * vx + vy * vy;
      const r = width / 2 + 1 / n;
      const span = (a: number, b: number) => [Math.max(0, Math.floor((Math.min(a, b) - r) * n)), Math.min(n - 1, Math.ceil((Math.max(a, b) + r) * n))];
      const [[x0, x1], [y0, y1]] = [span(ax, bx), span(ay, by)];
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const [px, py] = [(x + 0.5) / n - ax, (y + 0.5) / n - ay];
          const t = len ? Math.max(0, Math.min(1, (px * vx + py * vy) / len)) : 0;
          const v = Math.max(0, Math.min(1, (width / 2 - Math.hypot(px - t * vx, py - t * vy)) * n + 0.5));
          const i = y * n + x;
          if (v > out[i]) out[i] = v;
        }
    }
  return out;
}
const word = (letters: readonly Stroke[][], y: number, size: number): Stroke[] => letters.flatMap((l, i) => l.map((s) => s.map(([a, b]) => [0.5 + size * (1.32 * (i - letters.length / 2) + 0.16 + a), y + size * b * 1.5] as const)));
const H: Stroke[] = [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]];
const E: Stroke[] = [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0, 0.5], [0.8, 0.5]]];
const A: Stroke[] = [[[0, 1], [0.5, 0], [1, 1]], [[0.2, 0.65], [0.8, 0.65]]];
const T: Stroke[] = [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]];
const L: Stroke[] = [[[0, 0], [0, 1], [1, 1]]];
const O: Stroke[] = [Array.from({ length: 25 }, (_, i) => [0.5 + 0.5 * Math.cos((i * Math.PI) / 12), 0.5 + 0.5 * Math.sin((i * Math.PI) / 12)] as const)];
/** A word to begin with. */
export const HELLO: Stroke[] = [...word([H, E, A, T], 0.14, 0.155), ...word([H, E, L, L, O], 0.58, 0.125)];
