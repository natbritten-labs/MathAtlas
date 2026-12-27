/** Counting without seeing the whole: pictures made of square cells, each filled or empty. */
export interface Picture {
  w: number;
  h: number;
  cells: Uint8Array;
}
export const blank = (w: number, h: number): Picture => ({ w, h, cells: new Uint8Array(w * h) });
const get = (p: Picture, x: number, y: number) => (x >= 0 && y >= 0 && x < p.w && y < p.h ? p.cells[y * p.w + x] : 0);

/**
 * What a counter standing at a grid corner reports from the four cells round it, in quarters: +1 where one cell is
 * filled, −1 where three are, and +2 where two are filled that only touch at the corner, if touching does not join
 * them, or −2 if it does (S. B. Gray, 1971). All reports together make four times pieces minus holes.
 */
export function report(p: Picture, x: number, y: number, touching: boolean): number {
  const [a, b, c, d] = [get(p, x - 1, y - 1), get(p, x, y - 1), get(p, x - 1, y), get(p, x, y)];
  const n = a + b + c + d;
  if (n === 1) return 1;
  if (n === 3) return -1;
  if (n === 2 && a === d) return touching ? -2 : 2;
  return 0;
}
export function eulerByReports(p: Picture, touching: boolean): number {
  let s = 0;
  for (let y = 0; y <= p.h; y++) for (let x = 0; x <= p.w; x++) s += report(p, x, y, touching);
  return s / 4;
}
/** Pieces and holes found by flooding, which does see the whole. Ground and figure use opposite ideas of touching. */
export function flooding(p: Picture, touching: boolean): { pieces: number; holes: number } {
  const [W, H] = [p.w + 2, p.h + 2];
  const seen = new Uint8Array(W * H);
  const count = (value: number, corners: boolean) => {
    let n = 0;
    for (let s = 0; s < W * H; s++) {
      if (seen[s] || get(p, (s % W) - 1, Math.floor(s / W) - 1) !== value) continue;
      n++;
      const stack = [s];
      seen[s] = 1;
      while (stack.length) {
        const c = stack.pop()!;
        const [x, y] = [c % W, Math.floor(c / W)];
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if ((!dx && !dy) || (dx && dy && !corners)) continue;
          const [u, v] = [x + dx, y + dy];
          if (u < 0 || v < 0 || u >= W || v >= H || seen[v * W + u] || get(p, u - 1, v - 1) !== value) continue;
          seen[v * W + u] = 1;
          stack.push(v * W + u);
        }
      }
    }
    return n;
  };
  return { pieces: count(1, touching), holes: count(0, !touching) - 1 };
}
/** Vertices minus edges plus faces of the union of closed cells where a count reaches a level. */
export function eulerAbove(count: ArrayLike<number>, w: number, h: number, level: number): number {
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && count[y * w + x] >= level;
  let s = 0;
  for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) {
    const [a, b, c, d] = [on(x - 1, y - 1), on(x, y - 1), on(x - 1, y), on(x, y)];
    if (d) s++;
    if (b || d) s--;
    if (c || d) s--;
    if (a || b || c || d) s++;
  }
  return s;
}
/**
 * The integral of a count with respect to Euler characteristic: add up the characteristic of each layer. If every
 * thing counted covers a patch with characteristic 1, the answer is the number of things, however they overlap
 * (Baryshnikov and Ghrist, 2009).
 */
export function eulerIntegral(count: ArrayLike<number>, w: number, h: number): { layers: number[]; total: number } {
  const top = Array.from(count).reduce((a, b) => Math.max(a, b), 0);
  const layers = Array.from({ length: top }, (_, i) => eulerAbove(count, w, h, i + 1));
  return { layers, total: layers.reduce((a, b) => a + b, 0) };
}

/** The number of regions a drawing on the ball leaves, by flooding, with the paper's rim taken as part of one region. */
export function groundPieces(p: Picture): number {
  return flooding(p, true).holes + 1;
}
