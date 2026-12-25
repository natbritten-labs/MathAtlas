/** Routes on a grid of streets that go only right and up. Corners run from (0, 0) to (w, h). */

const at = (w: number, x: number, y: number) => y * (w + 1) + x;

/** The number of ways from the start to every corner. */
export function routesFrom(w: number, h: number, closed: ReadonlySet<number> = new Set()): bigint[] {
  const ways = new Array<bigint>((w + 1) * (h + 1)).fill(BigInt(0));
  for (let y = 0; y <= h; y++)
    for (let x = 0; x <= w; x++) {
      const k = at(w, x, y);
      if (closed.has(k)) continue;
      ways[k] = x === 0 && y === 0 ? BigInt(1) : (x ? ways[k - 1] : BigInt(0)) + (y ? ways[k - w - 1] : BigInt(0));
    }
  return ways;
}

/** The number of ways from every corner to the end. */
export function routesTo(w: number, h: number, closed: ReadonlySet<number> = new Set()): bigint[] {
  const flipped = new Set([...closed].map((k) => at(w, w, h) - k));
  return routesFrom(w, h, flipped).reverse();
}

/** A route from start to end, all equally likely, as corners; null when there is none. */
export function randomRoute(w: number, h: number, closed: ReadonlySet<number>, rng: () => number): [number, number][] | null {
  const to = routesTo(w, h, closed);
  if (to[0] === BigInt(0)) return null;
  const out: [number, number][] = [[0, 0]];
  for (let x = 0, y = 0; x < w || y < h; ) {
    const right = x < w ? to[at(w, x + 1, y)] : BigInt(0);
    const up = y < h ? to[at(w, x, y + 1)] : BigInt(0);
    if (Number((right * BigInt(1_000_000_007)) / (right + up)) / 1_000_000_007 > rng()) x++;
    else if (up > BigInt(0)) y++;
    else x++;
    out.push([x, y]);
  }
  return out;
}

/**
 * A fence that every route must cross exactly once. fence[x] is how many corners of column x lie on
 * the starting side, never rising as x grows, so the corners before it form a staircase.
 */
export interface Crossing {
  from: [number, number];
  to: [number, number];
  before: bigint;
  after: bigint;
  ways: bigint;
}

export function crossings(w: number, h: number, fence: readonly number[]): Crossing[] {
  const a = routesFrom(w, h);
  const b = routesTo(w, h);
  const out: Crossing[] = [];
  for (let x = 0; x <= w; x++) {
    const top = fence[x];
    if (top >= 1 && top <= h) out.push({ from: [x, top - 1], to: [x, top], before: a[at(w, x, top - 1)], after: b[at(w, x, top)], ways: BigInt(0) });
    if (x < w) for (let y = fence[x + 1]; y < top; y++) out.push({ from: [x, y], to: [x + 1, y], before: a[at(w, x, y)], after: b[at(w, x + 1, y)], ways: BigInt(0) });
  }
  for (const c of out) c.ways = c.before * c.after;
  return out;
}

/** Make a fence legal: between 0 and h + 1, never rising, the start before it and the end after it. */
export function legalFence(fence: readonly number[], h: number): number[] {
  const f = fence.map((v) => Math.max(0, Math.min(h + 1, Math.round(v))));
  f[0] = Math.max(1, f[0]);
  f[f.length - 1] = Math.min(h, f[f.length - 1]);
  for (let i = 1; i < f.length; i++) f[i] = Math.min(f[i], f[i - 1]);
  return f;
}

/* Steps as letters: true is right, false is up. */

/** The first moment a path from (0, 0) stands above the diagonal y = x, or −1. */
export function firstBad(steps: readonly boolean[]): number {
  let height = 0;
  for (let i = 0; i < steps.length; i++) {
    height += steps[i] ? -1 : 1;
    if (height > 0) return i;
  }
  return -1;
}

/** André's reflection: swap right and up in everything after the first bad step. Doing it twice undoes it. */
export function reflectTail(steps: readonly boolean[]): boolean[] {
  const bad = firstBad(steps);
  return bad < 0 ? [...steps] : steps.map((s, i) => (i > bad ? !s : s));
}
