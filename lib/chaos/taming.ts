/** Using chaos: holding it still with small nudges, hiding a message in it, and steering by it. */
import { HENON_B, henon, speak } from '@/lib/chaos/stretch';

export type Place = [number, number];

// ---------------------------------------------------------------------------
// Ott, Grebogi and Yorke (Phys. Rev. Lett. 64, 1196, 1990), on Hénon's map
// ---------------------------------------------------------------------------

/** The dial of the map when nobody touches it. */
export const DIAL = 1.4;
export const HOLDABLE = [
  { word: '1', name: 'Rest on one point' },
  { word: '01', name: 'Swap between two' },
  { word: '0111', name: 'Go round four' },
  { word: '010111', name: 'Go round six' },
] as const;
export interface Hold {
  points: Place[];
  /** Nudge at each point: −(row · how far off we are). */
  rows: Place[];
}
/** The cycle a word spells, and the nudges that keep a nearby orbit on it. */
export function planHold(word: string): Hold | null {
  const cycle = speak(word, DIAL);
  if (!cycle) return null;
  const n = word.length;
  const x = cycle.xs;
  const points = x.map((v, i): Place => [v, HENON_B * x[(i + n - 1) % n]]);
  // At each point, the direction (as a row) that measures distance along the way out.
  const rowsOut: Place[] = points.map((_, i) => {
    let m = [1, 0, 0, 1];
    for (let k = 0; k < n; k++) {
      const p = -2 * DIAL * x[(i + k) % n];
      m = [p * m[0] + m[2], p * m[1] + m[3], HENON_B * m[0], HENON_B * m[1]];
    }
    const t = m[0] + m[3];
    const det = m[0] * m[3] - m[1] * m[2];
    const root = Math.sqrt(t * t - 4 * det);
    const grow = Math.abs(t + root) > Math.abs(t - root) ? (t + root) / 2 : (t - root) / 2;
    const row: Place = Math.abs(m[2]) > 1e-12 ? [m[2], grow - m[0]] : [grow - m[3], m[1]];
    const size = Math.hypot(...row);
    return [row[0] / size, row[1] / size];
  });
  const rows = points.map((_, i): Place => {
    const f = rowsOut[(i + 1) % n];
    // Slopes of the map at this point, and what a nudge of the dial does: it adds −x² · nudge to x.
    const p = -2 * DIAL * x[i];
    const push = f[0] * -(x[i] * x[i]);
    return [(f[0] * p + f[1] * HENON_B) / push, f[0] / push];
  });
  return { points, rows };
}
/** The nudge for a point near the cycle, or 0 when a nudge within the limit would not do. */
export function nudgeFor(h: Hold, x: number, y: number, limit: number): number {
  let best = Infinity;
  let at = 0;
  h.points.forEach((p, i) => {
    const d = Math.hypot(x - p[0], y - p[1]);
    if (d < best) [best, at] = [d, i];
  });
  const nudge = -(h.rows[at][0] * (x - h.points[at][0]) + h.rows[at][1] * (y - h.points[at][1]));
  return Math.abs(nudge) <= limit && best < 0.35 ? nudge : 0;
}
export const holdStep = (x: number, y: number, nudge: number): Place => henon(DIAL + nudge, x, y);
/** Steps before the orbit stays within 0.02 of the cycle for 60 steps running; null if that never happens. */
export function waitFor(h: Hold, limit: number, start: Place, most = 20000): number | null {
  let [x, y] = start;
  let kept = 0;
  for (let i = 0; i < most; i++) {
    [x, y] = holdStep(x, y, nudgeFor(h, x, y, limit));
    if (!(Math.abs(x) < 10)) return null;
    const d = Math.min(...h.points.map((p) => Math.hypot(x - p[0], y - p[1])));
    kept = d < 0.02 ? kept + 1 : 0;
    if (kept === 60) return i - 59;
  }
  return null;
}

// ---------------------------------------------------------------------------
// A message on a chaotic carrier (Pecora and Carroll 1990; Cuomo and Oppenheim, Phys. Rev. Lett. 71, 65, 1993)
// ---------------------------------------------------------------------------

export interface Keys {
  sigma: number;
  r: number;
  b: number;
}
export const KEYS: Keys = { sigma: 16, r: 45.6, b: 4 };
/** For a 1, the sender's third number is raised from 4 to 4.4. */
const MARK = 0.4;
const H = 0.004;
/** Time given to each bit, and samples in it. */
export const PER_BIT = 700;
export const MESSAGE_LIMIT = 16;
const ALPHABET = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ.!?-,';
export const cleanMessage = (text: string): string => Array.from(text.toUpperCase()).filter((c) => ALPHABET.includes(c)).join('').slice(0, MESSAGE_LIMIT);
export const toBits = (text: string): number[] => Array.from(text).flatMap((c) => { const k = ALPHABET.indexOf(c); return [16, 8, 4, 2, 1].map((b) => (k & b ? 1 : 0)); });
export const fromBits = (bits: readonly number[]): string => {
  let out = '';
  for (let i = 0; i + 4 < bits.length; i += 5) out += ALPHABET[bits.slice(i, i + 5).reduce((s, b) => 2 * s + b, 0)];
  return out;
};
/** The one number sent down the wire, x, for each step. */
export function send(bits: readonly number[], keys: Keys = KEYS): Float64Array {
  let s = [1.3, 2.1, 30];
  const f = ([x, y, z]: number[], b: number) => [keys.sigma * (y - x), keys.r * x - y - x * z, x * y - b * z];
  const step = (b: number) => {
    const k1 = f(s, b);
    const k2 = f(s.map((v, i) => v + (H / 2) * k1[i]), b);
    const k3 = f(s.map((v, i) => v + (H / 2) * k2[i]), b);
    const k4 = f(s.map((v, i) => v + H * k3[i]), b);
    s = s.map((v, i) => v + (H / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
  };
  for (let i = 0; i < 5000; i++) step(keys.b);
  const out = new Float64Array(bits.length * PER_BIT + 1);
  out[0] = s[0];
  for (let i = 0; i < bits.length * PER_BIT; i++) {
    step(keys.b + MARK * bits[Math.floor(i / PER_BIT)]);
    out[i + 1] = s[0];
  }
  return out;
}
export interface Heard {
  /** Gap between the wire and the receiver's own copy, step by step. */
  gap: Float64Array;
  /** Average squared gap over the second half of each bit. */
  power: number[];
  bits: number[];
}
/** The receiver's copy is driven by the wire. It falls into step when its numbers match the sender's. */
export function receive(wire: ArrayLike<number>, keys: Keys): Heard {
  const n = wire.length - 1;
  let [x, y, z] = [0, 0, 20];
  const gap = new Float64Array(n + 1);
  const f = (w: number, x: number, y: number, z: number) => [keys.sigma * (y - x), keys.r * w - y - w * z, w * y - keys.b * z];
  for (let i = -500; i < n; i++) {
    const [w0, w1] = i < 0 ? [wire[0], wire[0]] : [wire[i], wire[i + 1]];
    const wm = (w0 + w1) / 2;
    const a = f(w0, x, y, z);
    const b = f(wm, x + (H / 2) * a[0], y + (H / 2) * a[1], z + (H / 2) * a[2]);
    const c = f(wm, x + (H / 2) * b[0], y + (H / 2) * b[1], z + (H / 2) * b[2]);
    const d = f(w1, x + H * c[0], y + H * c[1], z + H * c[2]);
    x += (H / 6) * (a[0] + 2 * b[0] + 2 * c[0] + d[0]);
    y += (H / 6) * (a[1] + 2 * b[1] + 2 * c[1] + d[1]);
    z += (H / 6) * (a[2] + 2 * b[2] + 2 * c[2] + d[2]);
    if (i >= 0) gap[i + 1] = w1 - x;
  }
  const count = Math.floor(n / PER_BIT);
  const power = Array.from({ length: count }, (_, k) => {
    let s = 0;
    for (let i = Math.floor(PER_BIT * (k + 0.5)); i < PER_BIT * (k + 1); i++) s += gap[i] ** 2;
    return s / (PER_BIT / 2);
  });
  return { gap, power, bits: power.map((p) => (p > 0.12 ? 1 : 0)) };
}
export interface Tap {
  /** Half-sums and differences of neighbouring turning points of the wire, with the bit each belongs to. */
  points: { a: number; b: number; bit: number }[];
  /** The two piles that the tapper sorts the bits into. Which pile means 1 is still a guess between two. */
  bits: number[];
}
/**
 * Somebody with the wire but no keys. The turning points fall on two slightly different curves, one for each
 * kind of bit (Pérez and Cerdeira, Phys. Rev. Lett. 74, 1970, 1995).
 */
export function tap(wire: ArrayLike<number>): Tap {
  const turns: { at: number; v: number }[] = [];
  for (let i = 1; i + 1 < wire.length; i++) {
    const [a, b, c] = [wire[i - 1], wire[i], wire[i + 1]];
    // Outward turning points only: tops above zero, bottoms below.
    if ((b > 0 && b > a && b >= c) || (b < 0 && b < a && b <= c)) turns.push({ at: i, v: Math.abs(b) });
  }
  const points: Tap['points'] = [];
  for (let i = 1; i < turns.length; i++) {
    const bit = Math.floor(turns[i - 1].at / PER_BIT);
    if (Math.floor(turns[i].at / PER_BIT) !== bit) continue;
    points.push({ a: turns[i - 1].v, b: turns[i].v, bit });
  }
  const count = Math.floor((wire.length - 1) / PER_BIT);
  // Height of each point above the middle of its nearest neighbours along the curve.
  const order = points.map((_, i) => i).sort((i, j) => points[i].a - points[j].a);
  const above = new Float64Array(points.length);
  // A larger third number stretches the whole curve: up where it falls, down where it rises.
  const top = points.reduce((t, p) => (p.b > t.b ? p : t), { a: 0, b: -1 }).a;
  order.forEach((i, k) => {
    const near = order.slice(Math.max(0, k - 12), k + 13).map((j) => points[j].b).sort((p, q) => p - q);
    above[i] = (points[i].a > top ? 1 : -1) * (points[i].b - near[near.length >> 1]);
  });
  const score = new Float64Array(count);
  for (let k = 0; k < count; k++) {
    // Points near the peak, where the two slopes meet, say nothing clear.
    const mine = points.map((p, i) => (p.bit === k && Math.abs(p.a / top - 1) > 0.05 ? Math.max(-1.5, Math.min(1.5, above[i])) : NaN)).filter((v) => !Number.isNaN(v));
    score[k] = mine.length ? mine.reduce((s, v) => s + v, 0) / mine.length : 0;
  }
  // Two piles: start from the ends and settle.
  let [lo, hi] = [Math.min(...score), Math.max(...score)];
  let bits: number[] = [];
  for (let r = 0; r < 20; r++) {
    bits = Array.from(score, (s) => (Math.abs(s - hi) < Math.abs(s - lo) ? 1 : 0));
    const mean = (b: number, d: number) => { const v = Array.from(score).filter((_, i) => bits[i] === b); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : d; };
    [lo, hi] = [mean(0, lo), mean(1, hi)];
  }
  return { points, bits };
}

// ---------------------------------------------------------------------------
// Aiming (Shinbrot, Ott, Grebogi and Yorke, Phys. Rev. Lett. 65, 3215, 1990), on the kicked rotor
// ---------------------------------------------------------------------------

const TURN = 2 * Math.PI;
const wrap = (v: number) => v - Math.floor(v);
const kick = (x: number, y: number, K: number): Place => {
  const p = wrap(y + (K / TURN) * Math.sin(TURN * x));
  return [wrap(x + p), p];
};
const apart = (x: number, y: number, t: Place) => Math.hypot(x - t[0] - Math.round(x - t[0]), y - t[1] - Math.round(y - t[1]));
export interface Aimed {
  /** Kicks until the target is reached with no nudge; null if not within the limit. */
  drift: number | null;
  /** The best nudge found, and its journey. */
  steered: { nudge: Place; path: Place[] } | null;
}
export function aim(from: Place, target: Place, K: number, nudge: number, size: number, { most = 20000, tries = 6000, kicks = 60 } = {}): Aimed {
  let [x, y] = from;
  let drift: number | null = apart(x, y, target) < size ? 0 : null;
  for (let i = 1; i <= most && drift === null; i++) {
    [x, y] = kick(x, y, K);
    if (apart(x, y, target) < size) drift = i;
  }
  const xs = new Float64Array(tries);
  const ys = new Float64Array(tries);
  const offset = (i: number): Place => {
    // A sunflower of nudges, evenly spread over the disc; number 0 is no nudge at all.
    const r = nudge * Math.sqrt(i / tries);
    return [r * Math.cos(2.399963 * i), r * Math.sin(2.399963 * i)];
  };
  for (let i = 0; i < tries; i++) {
    const [dx, dy] = offset(i);
    xs[i] = wrap(from[0] + dx);
    ys[i] = wrap(from[1] + dy);
  }
  for (let k = 0; k <= kicks; k++) {
    for (let i = 0; i < tries; i++) {
      if (apart(xs[i], ys[i], target) < size) {
        const [dx, dy] = offset(i);
        const path: Place[] = [[wrap(from[0] + dx), wrap(from[1] + dy)]];
        for (let j = 0; j < k; j++) path.push(kick(...path[path.length - 1], K));
        return { drift, steered: { nudge: [dx, dy], path } };
      }
      [xs[i], ys[i]] = kick(xs[i], ys[i], K);
    }
  }
  return { drift, steered: null };
}
