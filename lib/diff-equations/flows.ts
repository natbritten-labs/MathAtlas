/** Living systems and loops: predators and prey, epidemics, chemical clocks, switches; and tools for whole portraits. */
import { step2, type Box, type Law2, type M2 } from './plane';
import { bisect, lottery } from './solve';

// ---------------------------------------------------------------- foxes and rabbits
export interface Hunt {
  /** Births of rabbits per head. */
  a: number;
  /** Rabbits eaten per fox and rabbit. */
  b: number;
  /** Deaths of foxes per head. */
  c: number;
  /** Fox births per rabbit eaten and fox. */
  d: number;
  /** Share of both that the hunters take per unit of time. */
  e: number;
}
export const HUNT: Hunt = { a: 1, b: 0.5, c: 0.75, d: 0.25, e: 0 };
export const huntLaw = (h: Hunt): Law2 => (x, y) => [x * (h.a - h.e - h.b * y), y * (h.d * x - h.c - h.e)];
/** The balance, which is also the average over any full cycle. Fishing raises the prey and lowers the predators (Volterra 1926). */
export const huntRest = (h: Hunt): [number, number] => [(h.c + h.e) / h.d, Math.max(0, h.a - h.e) / h.b];
/** Stays the same along every path. */
export const huntHeight = (h: Hunt, x: number, y: number): number => h.d * x - (h.c + h.e) * Math.log(x) + h.b * y - (h.a - h.e) * Math.log(y);
/** Crowded rabbits and foxes that can only eat so much (Rosenzweig and MacArthur 1963), in scaled units: rests at x = m/(1 − m), and circles for good once K > (1 + m)/(1 − m). */
export const crowdLaw = (K: number, m = 0.4, s = 0.5): Law2 => (x, y) => [x * (1 - x / K) - (x * y) / (1 + x), s * y * (x / (1 + x) - m) * 2];
export const crowdTurns = (m = 0.4): number => (1 + m) / (1 - m);

export interface Herd {
  rabbits: number;
  foxes: number;
  time: number;
}
/**
 * Single animals that are born, eaten and die by chance, at the rates of the equation, on a field where `unit` animals count as 1 (Gillespie 1977).
 * Runs until `until`, or until `most` events have happened.
 */
export function chance(s: Herd, h: Hunt, unit: number, until: number, random: () => number, most = 4000): void {
  for (let k = 0; k < most; k++) {
    const { rabbits: R, foxes: F } = s;
    const r = [h.a * R, h.e * R, (h.b * R * F) / unit, (h.d * R * F) / unit, (h.c + h.e) * F];
    const sum = r[0] + r[1] + r[2] + r[3] + r[4];
    if (!sum) {
      s.time = until;
      return;
    }
    const wait = -Math.log(1 - random()) / sum;
    if (s.time + wait > until) {
      s.time = until;
      return;
    }
    s.time += wait;
    let pick = random() * sum;
    let i = 0;
    while (i < 4 && (pick -= r[i]) >= 0) i++;
    if (i === 0) s.rabbits++;
    else if (i <= 2) s.rabbits--;
    else if (i === 3) s.foxes++;
    else s.foxes--;
  }
}

// ---------------------------------------------------------------- an epidemic
export interface Outbreak {
  /** Shares of the population: may catch it, are infectious, are over it. One value a day. */
  s: Float64Array;
  i: Float64Array;
  r: Float64Array;
}
/** Kermack and McKendrick's equations (1927). `contact` gives the share of ordinary contacts kept on each day; `jab` the share of everyone vaccinated per day from `jabFrom`. */
export function epidemic(R0: number, sick: number, contact: (day: number) => number, days: number, { seed = 1e-4, jab = 0, jabFrom = 0, immune = 0 } = {}): Outbreak {
  const out: Outbreak = { s: new Float64Array(days + 1), i: new Float64Array(days + 1), r: new Float64Array(days + 1) };
  let [s, i] = [Math.max(0, 1 - seed - immune), seed];
  const n = 8;
  const h = 1 / n;
  const f = (S: number, I: number, t: number): [number, number] => {
    const c = ((R0 * contact(t)) / sick) * S * I;
    const v = t >= jabFrom && S > 0 ? Math.min(jab, S * 20) : 0;
    return [-c - v, c - I / sick];
  };
  for (let d = 0; d <= days; d++) {
    out.s[d] = s;
    out.i[d] = i;
    out.r[d] = 1 - s - i;
    for (let k = 0; k < n; k++) {
      const t = d + k * h;
      const [a, p] = f(s, i, t);
      const [b, q] = f(s + (h / 2) * a, i + (h / 2) * p, t + h / 2);
      const [c, u] = f(s + (h / 2) * b, i + (h / 2) * q, t + h / 2);
      const [e, w] = f(s + h * c, i + h * u, t + h);
      s = Math.max(0, s + (h / 6) * (a + 2 * b + 2 * c + e));
      i += (h / 6) * (p + 2 * q + 2 * u + w);
    }
  }
  return out;
}
/** Share that has had it when an epidemic without measures is over: the root of z = 1 − s₀ e^{−R₀ z}. */
export function finalSize(R0: number, s0 = 1): number {
  if (R0 * s0 <= 1 + 1e-9) return 0;
  return bisect((z) => 1 - s0 * Math.exp(-R0 * z) - z - (1 - s0), 1e-9, 1);
}
/** Immune share at which one case leads to less than one more. */
export const herd = (R0: number): number => Math.max(0, 1 - 1 / R0);

// ---------------------------------------------------------------- loops
export const vanDerPol = (mu: number): Law2 => (x, y) => [y, mu * (1 - x * x) * y - x];
/** Lefever, Nicolis and Prigogine's chemical clock: rests at (a, b/a), beats once b > 1 + a². */
export const brusselator = (a: number, b: number): Law2 => (x, y) => [a - (b + 1) * x + x * x * y, b * x - x * x * y];
/** Two genes that switch each other off (Gardner, Cantor and Collins 2000). A chemical can disarm either repressor. */
export const toggle = (a: number, n: number, disarmX = 0, disarmY = 0): Law2 => (x, y) => [a / (1 + (y / (1 + disarmY)) ** n) - x, a / (1 + (x / (1 + disarmX)) ** n) - y];
/** Two kinds that share one food: x(1 − x − p y), r y(1 − y − q x). */
export const rivals = (p: number, q: number, r = 0.8): Law2 => (x, y) => [x * (1 - x - p * y), r * y * (1 - y - q * x)];

/** The loop that a path settles into: its points over one turn, its period, or null if it comes to rest or runs away. */
export function settledLoop(law: Law2, x: number, y: number, dt = 0.01, wait = 200, centre: readonly [number, number] = [0, 0]): { loop: [number, number][]; period: number } | null {
  for (let t = 0; t < wait; t += dt) [x, y] = step2(law, x, y, dt);
  if (!Number.isFinite(x + y)) return null;
  // One turn: from one upward crossing of the ray to the right of the centre to the next, always in the same sense.
  const loop: [number, number][] = [];
  let since = -1;
  let first: [number, number] | null = null;
  const [cx, cy] = centre;
  for (let n = 0; n < 60000; n++) {
    const [u, v] = step2(law, x, y, dt);
    if (y - cy < 0 !== v - cy < 0 && u > cx) {
      const s = (y - cy) / (y - v);
      const here: [number, number] = [x + s * (u - x), cy];
      if (first) {
        if (Math.hypot(here[0] - cx) < 1e-4) return null;
        if (Math.abs(here[0] - first[0]) > 0.02 * Math.abs(here[0] - cx)) return null;
        return { loop: [...loop, first], period: (n + s - since) * dt };
      }
      first = here;
      since = n + s;
      loop.push(here);
    }
    [x, y] = [u, v];
    if (!Number.isFinite(x + y)) return null;
    if (first) loop.push([x, y]);
  }
  return null;
}

// ---------------------------------------------------------------- fences and bowls
export interface Gate {
  /** A stretch of fence and the lowest inward speed along it, as a share of the full speed there. */
  a: readonly [number, number];
  b: readonly [number, number];
  inward: number;
}
/** Checks a closed fence, given anticlockwise: does the flow cross it inwards everywhere? For an inner fence, ask for the flow outwards. Tested at 24 points a side. */
export function patrol(law: Law2, fence: readonly (readonly [number, number])[], keepIn = true): Gate[] {
  return fence.map((a, i) => {
    const b = fence[(i + 1) % fence.length];
    const [ux, uy] = [b[0] - a[0], b[1] - a[1]];
    const len = Math.hypot(ux, uy) || 1;
    let inward = Infinity;
    for (let k = 0; k <= 24; k++) {
      const [f, g] = law(a[0] + (k / 24) * ux, a[1] + (k / 24) * uy);
      const s = Math.hypot(f, g) || 1e-300;
      inward = Math.min(inward, ((keepIn ? 1 : -1) * (-uy * f + ux * g)) / (len * s));
    }
    return { a, b, inward };
  });
}
/** A bowl V = p x² + 2q xy + r y² over a law that rests at 0: the highest level below which V falls along every arrow, tested on 360 rays. */
export function bowlLevel(law: Law2, [p, q, r]: readonly [number, number, number], far: number): { level: number; worst: readonly [number, number] | null } {
  if (!(p > 0 && p * r > q * q)) return { level: 0, worst: null };
  let level = Infinity;
  let worst: readonly [number, number] | null = null;
  for (let k = 0; k < 360; k++) {
    const [c, s] = [Math.cos((k * Math.PI) / 180), Math.sin((k * Math.PI) / 180)];
    const v1 = p * c * c + 2 * q * c * s + r * s * s;
    for (let j = 1; j <= 240; j++) {
      const d = (far * j) / 240;
      const v = v1 * d * d;
      if (v >= level) break;
      const [x, y] = [d * c, d * s];
      const [f, g] = law(x, y);
      if (2 * (p * x * f + q * (x * g + y * f) + r * y * g) >= 0) {
        level = v * (j === 1 ? 0 : ((j - 1) / j) ** 2);
        worst = [x, y];
        break;
      }
      if (j === 240) level = v;
    }
  }
  return { level: Number.isFinite(level) ? level : 0, worst };
}
/** The bowl that suits the linear part: AᵀP + PA = −1. Null if the linear part does not pull everything in. */
export function naturalBowl([a, b, c, d]: M2): [number, number, number] | null {
  const [t, D] = [a + d, a * d - b * c];
  if (!(t < 0 && D > 0)) return null;
  // Solved by hand for the 2 × 2 case.
  const k = -1 / (2 * t * D);
  return [k * (D + c * c + d * d), -k * (a * c + b * d), k * (D + a * a + b * b)];
}

// ---------------------------------------------------------------- the whole plane in a disc
/** Poincaré's disc: (x, y) → (x, y)/√(1 + x² + y²). For a polynomial law of degree n the flow, slowed by a positive factor, runs smoothly up to the rim. */
export function onDisc(law: Law2, degree: number): Law2 {
  return (u, v) => {
    const w = Math.max(1e-3, Math.sqrt(Math.max(0, 1 - u * u - v * v)));
    const [f, g] = law(u / w, v / w);
    const k = w ** degree;
    const [F, G] = [k * f, k * g];
    return [F * (1 - u * u) - u * v * G, G * (1 - v * v) - u * v * F];
  };
}
export interface FarRest {
  angle: number;
  /** Do paths near the rim run out to it here? */
  pulls: boolean;
  /** Does the flow along the rim run towards it? */
  gathers: boolean;
}
/** Directions in which straight lines run off to infinity: rest points on the rim. Empty if the flow runs round the rim, null if the whole rim is at rest. */
export function farRests(law: Law2, degree: number): FarRest[] | null {
  const D = onDisc(law, degree);
  const along = (a: number) => {
    const [f, g] = D(Math.cos(a), Math.sin(a));
    return -Math.sin(a) * f + Math.cos(a) * g;
  };
  const out: FarRest[] = [];
  const n = 720;
  const v = Array.from({ length: n + 1 }, (_, i) => along((2 * Math.PI * (i + 0.37)) / n));
  const top = Math.max(...v.map(Math.abs));
  if (top < 1e-2) return null;
  for (let i = 0; i < n; i++) {
    if (v[i] > 0 === v[i + 1] > 0) continue;
    const a = bisect(along, (2 * Math.PI * (i + 0.37)) / n, (2 * Math.PI * (i + 1.37)) / n, 40);
    const [f, g] = law(1e4 * Math.cos(a), 1e4 * Math.sin(a));
    out.push({ angle: a % (2 * Math.PI), pulls: f * Math.cos(a) + g * Math.sin(a) > 0, gathers: v[i] > 0 });
  }
  return out;
}

/** Which rest point each start ends at, for a picture: runs every cell of a grid until it is near one of `ends`. 255 where none is reached in time. */
export function* basins(law: Law2, box: Box, nx: number, ny: number, ends: readonly (readonly [number, number])[], time = 40, dt = 0.05, near = 0.05): Generator<Uint8Array, Uint8Array> {
  const out = new Uint8Array(nx * ny).fill(255);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      let x = box.x0 + ((i + 0.5) / nx) * (box.x1 - box.x0);
      let y = box.y1 - ((j + 0.5) / ny) * (box.y1 - box.y0);
      for (let t = 0; t < time; t += dt) {
        [x, y] = step2(law, x, y, dt);
        if (!(Math.abs(x) + Math.abs(y) < 1e3)) break;
        const k = ends.findIndex(([a, b]) => Math.abs(a - x) < near && Math.abs(b - y) < near);
        if (k >= 0) {
          out[j * nx + i] = k;
          break;
        }
      }
    }
    if (j % 8 === 7) yield out;
  }
  return out;
}
/** Scattered starts that are the same on every visit. */
export function scatter(n: number, box: Box, seed = 1): [number, number][] {
  const r = lottery(seed);
  return Array.from({ length: n }, () => [box.x0 + r() * (box.x1 - box.x0), box.y0 + r() * (box.y1 - box.y0)]);
}
