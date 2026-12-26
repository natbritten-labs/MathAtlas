/** Drums of any shape: their modes, their notes, the sound of a blow, and what the notes give away about the shape. */
import { GWW_DRUMS } from '@/lib/fourier/drums';
import { assemble, freePoints, inside, meshOf, outline, restrict, valueAt, type Mesh, type P2 } from './mesh';
import { factorise, lowestModes } from './linear';

export interface Drum {
  shape: P2[];
  mesh: Mesh;
  /** Squares of the frequencies, rising, for a membrane on which waves travel at speed 1. */
  values: number[];
  /** Heights at all points of the mesh; the integral of the square is 1. */
  modes: Float64Array[];
}
export const SPACING = 0.075;

export function makeDrum(shape: readonly P2[], count = 40, spacing = SPACING): Drum {
  const mesh = meshOf(shape, spacing);
  const { stiffness, mass } = assemble(mesh);
  const free = freePoints(mesh);
  const { values, vectors } = lowestModes(restrict(stiffness, free), restrict(mass, free), count);
  return {
    shape: [...shape],
    mesh,
    values,
    modes: vectors.map((v) => {
      const full = new Float64Array(mesh.x.length);
      free.forEach((i, k) => (full[i] = v[k]));
      return full;
    }),
  };
}
/** How many modes of the drum have a value below `limit`, counted without computing any of them (Sylvester's law of inertia). */
export function countBelow(d: Drum, limit: number): number {
  const { stiffness, mass } = assemble(d.mesh);
  const free = freePoints(d.mesh);
  return factorise(restrict(stiffness, free), restrict(mass, free), -limit).negative;
}

const ring = (r: (a: number) => number, n: number): P2[] => Array.from({ length: n }, (_, i) => [r((2 * Math.PI * i) / n) * Math.cos((2 * Math.PI * i) / n), r((2 * Math.PI * i) / n) * Math.sin((2 * Math.PI * i) / n)] as P2);
/** Puts points along the sides of a polygon, keeping its corners. */
export function sides(corners: readonly P2[], spacing: number): P2[] {
  return corners.flatMap(([x, y], i) => {
    const [bx, by] = corners[(i + 1) % corners.length];
    const n = Math.max(1, Math.round(Math.hypot(bx - x, by - y) / spacing));
    return Array.from({ length: n }, (_, k) => [x + ((bx - x) * k) / n, y + ((by - y) * k) / n] as P2);
  });
}
export const SHAPES: { id: string; name: string; shape: (spacing: number) => P2[] }[] = [
  { id: 'round', name: 'Round', shape: (s) => ring(() => 1, Math.round((2 * Math.PI) / s)) },
  { id: 'square', name: 'Square', shape: (s) => sides([[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9]], s) },
  { id: 'bean', name: 'Bean', shape: (s) => outline(ring((a) => 0.95 - 0.42 * Math.cos(a - 1.2) - 0.12 * Math.cos(3 * a), 200), s) as P2[] },
  { id: 'star', name: 'Star', shape: (s) => outline(ring((a) => 0.86 + 0.28 * Math.cos(5 * a - Math.PI / 2), 240), s) as P2[] },
  { id: 'fish', name: 'Fish', shape: (s) => sides([[-1.35, -0.55], [-0.95, -0.12], [-0.4, -0.5], [0.3, -0.62], [0.95, -0.35], [1.3, 0], [0.95, 0.35], [0.3, 0.62], [-0.4, 0.5], [-0.95, 0.12], [-1.35, 0.55]], s) },
  { id: 'long', name: 'Long and thin', shape: (s) => sides([[-1.5, -0.3], [1.5, -0.3], [1.5, 0.3], [-1.5, 0.3]], s) },
];

/** Hertz of a mode: a round drum of radius 1 is tuned so that its lowest note is 110 Hz. */
export const TUNING = 110 / 2.404825557695773;
export const pitch = (value: number): number => TUNING * Math.sqrt(value);

/** How strongly a tap at a point sets each mode going: a sudden push gives mode j the speed φⱼ(p), so the height φⱼ(p)/ωⱼ. */
export function strike(d: Drum, x: number, y: number): number[] {
  return d.modes.map((m, j) => (valueAt(d.mesh, m, x, y) ?? 0) / Math.sqrt(d.values[j]));
}
/** Each mode dies away, high ones sooner. Times in seconds of sound. */
export const fading = (value: number, damping = 1): number => damping * (1.6 + 0.028 * pitch(value));
/** The sound of a blow: the sum of the modes, each ringing at its own frequency. */
export function drumSound(values: readonly number[], amounts: readonly number[], seconds: number, rate: number): Float32Array {
  const n = Math.round(seconds * rate);
  const out = new Float32Array(n);
  let peak = 0;
  // The ear hears the speed of the skin rather than its height, hence the factor ω.
  const weight = amounts.map((a, j) => a * Math.sqrt(values[j]));
  weight.forEach((a, j) => {
    const f = pitch(values[j]);
    if (!a || f > rate / 2.2) return;
    const w = (2 * Math.PI * f) / rate;
    const r = Math.exp(-fading(values[j]) / rate);
    let [s1, s2] = [a * r * Math.sin(w), 0];
    const [c1, c2] = [2 * r * Math.cos(w), r * r];
    for (let i = 1; i < n; i++) {
      out[i] += s1;
      [s1, s2] = [c1 * s1 - c2 * s2, s1];
    }
  });
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  if (peak > 0) for (let i = 0; i < n; i++) out[i] *= (0.9 / peak) * Math.min(1, i / 40);
  return out;
}

/** What Weyl's law, with Ivrii's second term, expects the number of modes below λ to be. */
export const weyl = (size: number, rim: number, value: number): number => (size * value) / (4 * Math.PI) - (rim * Math.sqrt(value)) / (4 * Math.PI);
/** Area and rim that fit a list of modes best: least squares on the steps of the count, with a constant left free. */
export function hearShape(values: readonly number[]): { area: number; rim: number } {
  const rows = values.map((v, j) => [v / (4 * Math.PI), -Math.sqrt(v) / (4 * Math.PI), 1, j + 0.5]);
  const m = [0, 1, 2].map((a) => [0, 1, 2, 3].map((b) => rows.reduce((s, r) => s + r[a] * r[b], 0)));
  for (let i = 0; i < 3; i++)
    for (let r = 0; r < 3; r++) {
      if (r === i) continue;
      const f = m[r][i] / m[i][i];
      for (let c = i; c < 4; c++) m[r][c] -= f * m[i][c];
    }
  return { area: m[0][3] / m[0][0], rim: m[1][3] / m[1][1] };
}
/** j₀,₁², the lowest value of the round drum of radius 1. Faber and Krahn: no drum of the same area has a lower one. */
export const ROUND_LOWEST = 5.783185962946784;
export const lowestOfRound = (size: number): number => (ROUND_LOWEST * Math.PI) / size;

// ---------------------------------------------------------------- two drums that sound the same

type Tri = [P2, P2, P2];
/**
 * Gordon, Webb and Wolpert's pair, cut into seven equal triangles. Neighbours are mirror images of each other in the side they share, so each
 * triangle can carry the same three kinds of side: 0 and 1 are the legs, 2 is the long side.
 */
export interface Tiling {
  corners: P2[];
  /** Corners in the order: end of leg 0, right angle, end of leg 1; so leg 0 joins the first two and leg 1 the last two. */
  tiles: Tri[];
  /** next[t][s] is the triangle across side s, or −1 at the rim. */
  next: [number, number, number][];
}
const reflect = (p: P2, a: P2, b: P2): P2 => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy);
  return [2 * (a[0] + t * dx) - p[0], 2 * (a[1] + t * dy) - p[1]];
};
const side = (t: Tri, s: number): [P2, P2, P2] => (s === 0 ? [t[0], t[1], t[2]] : s === 1 ? [t[1], t[2], t[0]] : [t[0], t[2], t[1]]);
const centre = (t: Tri): P2 => [(t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3];
export function tiling(corners: readonly P2[], first: Tri): Tiling {
  const tiles: Tri[] = [first];
  const next: [number, number, number][] = [[-1, -1, -1]];
  const find = (c: P2) => tiles.findIndex((t) => Math.hypot(centre(t)[0] - c[0], centre(t)[1] - c[1]) < 1e-9);
  for (let i = 0; i < tiles.length; i++)
    for (let s = 0; s < 3; s++) {
      const [a, b] = side(tiles[i], s);
      const other = tiles[i].map((p) => reflect(p, a, b)) as Tri;
      if (!inside(corners, ...centre(other))) continue;
      let k = find(centre(other));
      if (k < 0) {
        k = tiles.length;
        tiles.push(other);
        next.push([-1, -1, -1]);
      }
      next[i][s] = k;
    }
  return { corners: [...corners], tiles, next };
}
/** Every way to lay a first triangle on a drum so that seven mirror images fill it. */
function layings(corners: readonly P2[]): Tiling[] {
  const out: Tiling[] = [];
  for (let x = -3; x <= 3; x += 2)
    for (let y = -3; y <= 3; y += 2)
      for (const [dx, dy] of [[2, 2], [-2, 2], [-2, -2], [2, -2]])
        for (const flip of [false, true]) {
          const right: P2 = [x, y];
          const [p, q]: [P2, P2] = [[x + dx, y], [x, y + dy]];
          const t: Tri = flip ? [q, right, p] : [p, right, q];
          if (!inside(corners, ...centre(t))) continue;
          const made = tiling(corners, t);
          if (made.tiles.length === 7) out.push(made);
        }
  return out;
}
/** Signed swaps: across side s the function goes on in the neighbour, and at the rim it goes on as minus itself. */
const swap = (t: Tiling, s: number): number[][] => t.next.map((row, i) => t.next.map((_, j) => (row[s] === j ? 1 : row[s] < 0 && i === j ? -1 : 0)));

/**
 * The recipe that turns a mode of the first drum into one of the second: piece i of the new mode is the sum over j of recipe[i][j] times piece j of
 * the old one. It must respect all three swaps, T·Aₛ = Bₛ·T; that is a set of linear equations, solved here by elimination.
 */
export function transplant(): { a: Tiling; b: Tiling; recipe: number[][] } {
  for (const a of layings(GWW_DRUMS[0].vertices).slice(0, 1))
    for (const b of layings(GWW_DRUMS[1].vertices)) {
      const rows: number[][] = [];
      for (let s = 0; s < 3; s++) {
        const [A, B] = [swap(a, s), swap(b, s)];
        for (let i = 0; i < 7; i++)
          for (let j = 0; j < 7; j++) {
            const r = new Array<number>(49).fill(0);
            for (let k = 0; k < 7; k++) {
              r[7 * i + k] += A[k][j];
              r[7 * k + j] -= B[i][k];
            }
            rows.push(r);
          }
      }
      const pivots: number[] = [];
      let top = 0;
      for (let c = 0; c < 49 && top < rows.length; c++) {
        let best = top;
        for (let r = top; r < rows.length; r++) if (Math.abs(rows[r][c]) > Math.abs(rows[best][c])) best = r;
        if (Math.abs(rows[best][c]) < 1e-9) continue;
        [rows[top], rows[best]] = [rows[best], rows[top]];
        const p = rows[top][c];
        for (let k = c; k < 49; k++) rows[top][k] /= p;
        for (let r = 0; r < rows.length; r++) {
          const f = rows[r][c];
          if (r === top || !f) continue;
          for (let k = c; k < 49; k++) rows[r][k] -= f * rows[top][k];
        }
        pivots.push(c);
        top++;
      }
      const free = Array.from({ length: 49 }, (_, i) => i).filter((c) => !pivots.includes(c));
      for (const f of free) {
        const v = new Array<number>(49).fill(0);
        v[f] = 1;
        pivots.forEach((c, r) => (v[c] = -rows[r][f]));
        const recipe = Array.from({ length: 7 }, (_, i) => v.slice(7 * i, 7 * i + 7).map((q) => Math.round(q)));
        const whole = v.every((q) => Math.abs(q - Math.round(q)) < 1e-9);
        if (whole && recipe.every((r) => r.filter(Boolean).length === 3)) return { a, b, recipe };
      }
    }
  throw new Error('no recipe');
}
/** Where a point of tile `i` lies in tile `j` when one is folded onto the other: the same shares of the three corners. */
export function folded(from: Tri, to: Tri, x: number, y: number): P2 {
  const [p, q, r] = from;
  const d = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const b = ((x - p[0]) * (r[1] - p[1]) - (y - p[1]) * (r[0] - p[0])) / d;
  const c = ((q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])) / d;
  const a = 1 - b - c;
  return [a * to[0][0] + b * to[1][0] + c * to[2][0], a * to[0][1] + b * to[1][1] + c * to[2][1]];
}
