import { surfaceOf, type Surface } from './surface';

/**
 * Closed chains of rods in the plane, with one rod fixed to the table. The fixed rod runs from A to B; a rod turns at
 * A by the angle α and one at B by β, and in the chain of five their free ends P and Q are joined by two more rods.
 */
export type P2 = [number, number];
/**
 * Pieces, loops and hollows of the space of all shapes of a closed chain (up to moving it as a whole), counted from the
 * lengths alone. A set of rods is short if it is less than half the total. With the longest rod in every set, let a_k be
 * the number of short sets of k + 1 rods. Then the k-th number is a_k + a_{n−3−k} (Farber and Schütz, 2007), as long
 * as no set is exactly half.
 */
export function shapeSpace(lengths: readonly number[]): { betti: number[]; generic: boolean } {
  const n = lengths.length;
  const total = lengths.reduce((a, b) => a + b, 0);
  const longest = lengths.indexOf(Math.max(...lengths));
  const a = new Array<number>(n + 1).fill(0);
  let generic = true;
  for (let set = 1; set < 1 << n; set++) {
    if (!(set & (1 << longest))) continue;
    let [sum, size] = [0, 0];
    lengths.forEach((l, i) => {
      if (set & (1 << i)) [sum, size] = [sum + l, size + 1];
    });
    if (Math.abs(2 * sum - total) < 1e-9) generic = false;
    else if (2 * sum < total) a[size - 1]++;
  }
  return { betti: Array.from({ length: n - 2 }, (_, k) => a[k] + a[n - 3 - k]), generic };
}
/** How far the lengths are from the nearest critical case, where the chain can be laid out along a line. */
export function toCritical(lengths: readonly number[]): number {
  const total = lengths.reduce((a, b) => a + b, 0);
  let best = Infinity;
  for (let set = 0; set < 1 << lengths.length; set++) best = Math.min(best, Math.abs(2 * lengths.reduce((s, l, i) => s + (set & (1 << i) ? l : 0), 0) - total));
  return best;
}
export function nameSpace(betti: readonly number[]): string {
  if (!betti[0]) return 'nothing: the rods cannot close up';
  if (betti.length === 2) return betti[0] === 1 ? 'one circle' : 'two separate circles';
  if (betti[0] === 2) return 'two separate tori';
  const g = betti[1] / 2;
  return ['a sphere', 'a torus', 'a surface with 2 handles', 'a surface with 3 handles', 'a surface with 4 handles'][g] ?? `a surface with ${g} handles`;
}

export interface Arms {
  P: P2;
  Q: P2;
  /** Distance from P to Q. */
  d: number;
}
/** Lengths in order: at A, two in the middle (one for the chain of four), at B, the fixed rod. */
export function arms(lengths: readonly number[], alpha: number, beta: number): Arms {
  const n = lengths.length;
  const base = lengths[n - 1];
  const P: P2 = [-base / 2 + lengths[0] * Math.cos(alpha), lengths[0] * Math.sin(alpha)];
  const Q: P2 = [base / 2 + lengths[n - 2] * Math.cos(beta), lengths[n - 2] * Math.sin(beta)];
  return { P, Q, d: Math.hypot(P[0] - Q[0], P[1] - Q[1]) };
}
/** Positive where the two middle rods can join P and Q, zero where they are stretched or folded into a line. */
export function room(lengths: readonly number[], alpha: number, beta: number): number {
  const { d } = arms(lengths, alpha, beta);
  const [l, m] = [lengths[1], lengths[2]];
  // With equal rods the elbow is free to turn when P and Q meet, so that place counts as an edge too.
  const least = Math.max(Math.abs(l - m), 0.07 * (l + m));
  return ((l + m - d) * (d - least)) / ((l + m) * (l + m));
}
/** The elbow on one side or the other of the line from P to Q. */
export function elbow(lengths: readonly number[], a: Arms, side: number): P2 {
  const [l, m] = [lengths[1], lengths[2]];
  const d = Math.max(a.d, 1e-9);
  const x = Math.max(-l, Math.min(l, (l * l - m * m + d * d) / (2 * d)));
  const y = Math.sqrt(Math.max(0, l * l - x * x)) * Math.sign(side || 1);
  const [ux, uy] = [(a.Q[0] - a.P[0]) / d, (a.Q[1] - a.P[1]) / d];
  return [a.P[0] + x * ux - y * uy, a.P[1] + x * uy + y * ux];
}
const [BIG, SMALL, THICK] = [1.0, 0.52, 0.34];
/** Where a shape of the chain sits on the picture of its space: angles round a torus, the elbow's side as thickness. */
export function placeOnShell(alpha: number, beta: number, s: number): number[] {
  const r = SMALL + s;
  const c = BIG + r * Math.cos(beta);
  return [c * Math.cos(alpha), r * Math.sin(beta), -c * Math.sin(alpha)];
}
export const depthOf = (lengths: readonly number[], alpha: number, beta: number): number => THICK * Math.sqrt(Math.max(0, room(lengths, alpha, beta)));
/**
 * The space of shapes of a chain of five as a surface in space, or null if there is none. The pairs of angles that work
 * form a region on the torus of all pairs. Take it twice, once for each side of the elbow, and glue the copies along the
 * edge, where the two middle rods lie in one line.
 */
export function shapeSurface(lengths: readonly number[], n = 56): Surface | null {
  const k = (2 * Math.PI) / n;
  const value = Array.from({ length: n * n }, (_, i) => room(lengths, k * Math.floor(i / n), k * (i % n)) || -1e-12);
  const id = (i: number, j: number) => (i % n) * n + (j % n);
  const points: number[][] = [];
  const names = new Map<string, number>();
  const name = (key: string, place: () => number[]): number => {
    let v = names.get(key);
    if (v === undefined) {
      names.set(key, (v = points.length));
      points.push(place());
    }
    return v;
  };
  type Corner = readonly [number, number];
  const inside = ([i, j]: Corner, side: 1 | -1) => name(`${id(i, j)}${side}`, () => placeOnShell(k * i, k * j, side * depthOf(lengths, k * i, k * j)));
  const edge = (p: Corner, q: Corner) => {
    const [u, v] = [value[id(...p)], value[id(...q)]];
    const t = Math.max(0.08, Math.min(0.92, u / (u - v)));
    const key = [id(...p), id(...q)].sort((x, y) => x - y).join('|');
    return name(key, () => placeOnShell(k * (p[0] + t * (q[0] - p[0])), k * (p[1] + t * (q[1] - p[1])), 0));
  };
  const faces: number[][] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (const tri of [[[i, j], [i + 1, j], [i + 1, j + 1]], [[i, j], [i + 1, j + 1], [i, j + 1]]] as Corner[][]) for (const side of [1, -1] as const) {
    const ring: number[] = [];
    tri.forEach((p, e) => {
      const q = tri[(e + 1) % 3];
      const [u, v] = [value[id(...p)] > 0, value[id(...q)] > 0];
      if (u) ring.push(inside(p, side));
      if (u !== v) ring.push(edge(p, q));
    });
    if (ring.length < 3) continue;
    if (side < 0) ring.reverse();
    for (let m = 1; m + 1 < ring.length; m++) faces.push([ring[0], ring[m], ring[m + 1]]);
  }
  return faces.length ? surfaceOf(points, faces) : null;
}
/** The space of shapes of a chain of four: all pairs of angles whose ends are exactly one rod apart, as closed curves on the square of angles. */
export function shapeCurve(lengths: readonly number[], n = 90): [P2, P2][] {
  const f = (i: number, j: number) => arms(lengths, (2 * Math.PI * i) / n, (2 * Math.PI * j) / n).d - lengths[1];
  const out: [P2, P2][] = [];
  const row = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => f(i, j) || 1e-12));
  const k = (2 * Math.PI) / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (const tri of [[[i, j], [i + 1, j], [i + 1, j + 1]], [[i, j], [i, j + 1], [i + 1, j + 1]]]) {
    const cut: P2[] = [];
    for (let e = 0; e < 3; e++) {
      const [p, q] = [tri[e], tri[(e + 1) % 3]];
      const [u, v] = [row[p[0]][p[1]], row[q[0]][q[1]]];
      if (u < 0 === v < 0) continue;
      const t = u / (u - v);
      cut.push([k * (p[0] + t * (q[0] - p[0])), k * (p[1] + t * (q[1] - p[1]))]);
    }
    if (cut.length === 2) out.push([cut[0], cut[1]]);
  }
  return out;
}

/**
 * Two carts on a track shaped like a Y. Each cart is on one of three arms at a distance from the hub, and they may
 * not meet. A pair of places becomes a point in space: six sectors round a missing middle, and a fin on each border
 * for the times when both are on one arm.
 */
export interface Cart {
  arm: number;
  at: number;
}
const RING: [number, number][] = [[0, 1], [2, 1], [2, 0], [1, 0], [1, 2], [0, 2]];
/** The border between sector k and the next one, as a direction. Each border belongs to one cart at the hub. */
const ray = (k: number): number[] => [Math.cos((Math.PI / 3) * k), Math.sin((Math.PI / 3) * k), 0];
export function cartPlace(a: Cart, b: Cart): number[] {
  if (a.arm !== b.arm) {
    const k = RING.findIndex(([x, y]) => x === a.arm && y === b.arm);
    // Between sectors k and k + 1 one of the two carts stays put on its arm, and the other passes the hub.
    const next = RING[(k + 1) % 6];
    const aStays = next[0] === a.arm;
    const [toNext, toBefore] = aStays ? [a.at, b.at] : [b.at, a.at];
    return ray(k + 1).map((v, i) => v * toNext + ray(k)[i] * toBefore);
  }
  const first = a.at < b.at;
  const k = RING.findIndex((r, i) => {
    const n = RING[(i + 1) % 6];
    return first ? r[1] === b.arm && n[1] === b.arm : r[0] === a.arm && n[0] === a.arm;
  });
  const [near, far] = first ? [a.at, b.at] : [b.at, a.at];
  const r = ray(k + 1);
  return [r[0] * far, r[1] * far, near];
}
/** How many times round the missing middle a path of pairs goes. */
export function timesRound(path: readonly (readonly number[])[]): number {
  let t = 0;
  for (let i = 1; i < path.length; i++) {
    const d = Math.atan2(path[i][1], path[i][0]) - Math.atan2(path[i - 1][1], path[i - 1][0]);
    t += d - 2 * Math.PI * Math.round(d / (2 * Math.PI));
  }
  return t / (2 * Math.PI);
}
