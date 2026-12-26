/** Stretching and folding: how fast starts separate, kneading, the horseshoe, and the Hénon map's code words. */

export type Place = [number, number];

// ---------------------------------------------------------------------------
// A small ball of starts becomes a long thin ellipse
// ---------------------------------------------------------------------------

export type SheetId = 'henon' | 'cat' | 'baker' | 'turn';
export interface Sheet {
  id: SheetId;
  name: string;
  rule: string;
  step: (x: number, y: number) => Place;
  slopes: (x: number, y: number) => [number, number, number, number];
  view: { x: [number, number]; y: [number, number] };
  start: Place;
  /** Natural logs of the long-run stretch and squeeze per step, where they are known. */
  known?: [number, number];
}
const frac = (v: number) => v - Math.floor(v);
const CAT = Math.log((3 + Math.sqrt(5)) / 2);
export const SHEETS: readonly Sheet[] = [
  { id: 'henon', name: 'Hénon’s map', rule: '(x, y) → (1 − 1.4x² + y, 0.3x)', step: (x, y) => [1 - 1.4 * x * x + y, 0.3 * x], slopes: (x) => [-2.8 * x, 1, 0.3, 0], view: { x: [-1.5, 1.5], y: [-0.45, 0.45] }, start: [0.3, 0.12] },
  { id: 'cat', name: 'The cat map', rule: '(x, y) → (2x + y, x + y), wrapped', step: (x, y) => [frac(2 * x + y), frac(x + y)], slopes: () => [2, 1, 1, 1], view: { x: [0, 1], y: [0, 1] }, start: [0.31, 0.17], known: [CAT, -CAT] },
  { id: 'baker', name: 'Cut and stack', rule: '(x, y) → (2x, y/2), cut and stacked', step: (x, y) => (x < 0.5 ? [2 * x, y / 2] : [2 * x - 1, (y + 1) / 2]), slopes: () => [2, 0, 0, 0.5], view: { x: [0, 1], y: [0, 1] }, start: [0.3123, 0.41], known: [Math.LN2, -Math.LN2] },
  { id: 'turn', name: 'A plain turn', rule: 'turn by 40° about the middle', step: (x, y) => { const c = Math.cos((2 * Math.PI) / 9); const s = Math.sin((2 * Math.PI) / 9); return [0.5 + c * (x - 0.5) - s * (y - 0.5), 0.5 + s * (x - 0.5) + c * (y - 0.5)]; }, slopes: () => { const c = Math.cos((2 * Math.PI) / 9); const s = Math.sin((2 * Math.PI) / 9); return [c, -s, s, c]; }, view: { x: [0, 1], y: [0, 1] }, start: [0.75, 0.5], known: [0, 0] },
];
export const sheet = (id: SheetId): Sheet => SHEETS.find((s) => s.id === id)!;

export interface Stretch {
  /** Natural logs of the longest and shortest half-axes, for a ball of radius 1. */
  long: number;
  short: number;
  /** Direction of the long axis. */
  angle: number;
}
/** Singular values of the product of slopes along an orbit, kept in logs so that nothing overflows. */
export function stretchAlong(s: Sheet, start: Place, steps: number): Stretch {
  let m = [1, 0, 0, 1];
  let scale = 0;
  let area = 0;
  let [x, y] = start;
  for (let i = 0; i < steps; i++) {
    const [a, b, c, d] = s.slopes(x, y);
    m = [a * m[0] + b * m[2], a * m[1] + b * m[3], c * m[0] + d * m[2], c * m[1] + d * m[3]];
    area += Math.log(Math.abs(a * d - b * c));
    const k = Math.hypot(...m);
    m = m.map((v) => v / k);
    scale += Math.log(k);
    [x, y] = s.step(x, y);
  }
  const [a, b, c, d] = m;
  const sum = a * a + b * b + c * c + d * d;
  const det = a * d - b * c;
  const big = Math.sqrt((sum + Math.sqrt(Math.max(0, sum * sum - 4 * det * det))) / 2);
  const long = scale + Math.log(big);
  return { long, short: area - long, angle: 0.5 * Math.atan2(2 * (a * c + b * d), a * a + b * b - c * c - d * d) };
}

// ---------------------------------------------------------------------------
// The logistic rule with its dial switched to a word (Markus and Hess, Computers & Graphics 13, 553, 1989)
// ---------------------------------------------------------------------------

export const WORD_LIMIT = 12;
/** Cleans typed text into a word of As and Bs, or says what is wrong. */
export function parseWord(text: string, letters = 'AB', limit = WORD_LIMIT): string | { problem: string } {
  const w = text.toUpperCase().replace(/[\s,.]/g, '');
  if (!w) return { problem: `Type a word made of ${[...letters].join(' and ')}.` };
  const odd = [...w].find((c) => !letters.includes(c));
  if (odd) return { problem: `“${odd}” is not one of ${[...letters].join(', ')}.` };
  if (w.length > limit) return { problem: `Keep it to ${limit} letters.` };
  return w;
}
/** Lyapunov exponent of x → rx(1 − x) with r following the word. −∞ comes out as a large negative number. */
export function wordExponent(word: string, a: number, b: number, steps = 240, settle = 60): number {
  const n = word.length;
  // Not exactly 1/2, which falls to 0 when both dials stand at 4.
  let x = 0.499;
  let sum = 0;
  let product = 1;
  let counted = 0;
  const total = settle + Math.ceil(steps / n) * n;
  for (let i = 0; i < total; i++) {
    const r = word.charCodeAt(i % n) === 65 ? a : b;
    x = r * x * (1 - x);
    if (i < settle) continue;
    product *= Math.abs(r * (1 - 2 * x));
    counted++;
    if (product < 1e-30 || product > 1e30) {
      if (product === 0) return -10;
      sum += Math.log(product);
      product = 1;
    }
  }
  if (product === 0) return -10;
  return Math.max(-10, (sum + Math.log(product)) / counted);
}

// ---------------------------------------------------------------------------
// Dough
// ---------------------------------------------------------------------------

export type Kneading = 'fold' | 'cut';
/** Where a grain now at (x, y) was one kneading ago. */
export const unknead = (x: number, y: number, kind: Kneading): Place => (y < 0.5 ? [x / 2, 2 * y] : kind === 'cut' ? [(x + 1) / 2, 2 * y - 1] : [1 - x / 2, 2 - 2 * y]);
export const knead = (x: number, y: number, kind: Kneading): Place => (x < 0.5 ? [2 * x, y / 2] : kind === 'cut' ? [2 * x - 1, (y + 1) / 2] : [2 - 2 * x, 1 - y / 2]);
export function unkneadTimes(x: number, y: number, times: number, kind: Kneading): Place {
  for (let i = 0; i < times; i++) [x, y] = unknead(x, y, kind);
  return [x, y];
}
/** One kneading in slow motion: 0 is untouched, 0.5 is rolled out twice as long and half as high, 1 is folded back. */
export function kneadPartly(x: number, y: number, t: number, kind: Kneading): Place {
  if (t <= 0.5) {
    const k = 1 + 2 * t;
    return [k * x, y / k];
  }
  const s = 2 * t - 1;
  const [u, v] = [2 * x, y / 2];
  if (u <= 1) return [u, v];
  if (kind === 'cut') return [u - s, v + 0.5 * Math.min(1, 3 * s)];
  // The far half turns over about the point (1, 1/2).
  const a = Math.PI * s;
  const [dx, dy] = [u - 1, v - 0.5];
  return [1 + dx * Math.cos(a) - dy * Math.sin(a), 0.5 + dx * Math.sin(a) + dy * Math.cos(a)];
}

// ---------------------------------------------------------------------------
// Smale's horseshoe, with straight sides: three times as wide, a third as high, then bent over
// ---------------------------------------------------------------------------

/** One turn of the horseshoe, or null for a point in the middle third, which leaves the square. */
export function horseshoe(x: number, y: number): Place | null {
  if (x < 0 || x > 1 || y < 0 || y > 1) return null;
  if (x <= 1 / 3) return [3 * x, y / 3];
  if (x >= 2 / 3) return [3 - 3 * x, 1 - y / 3];
  return null;
}
/** The point whose future spells `future` and whose past, latest first, spells `past`; both are repeated for ever. */
export function pointOf(future: string, past: string): Place {
  let x = 0.5;
  let y = 0.5;
  const reps = (w: string) => Math.ceil(40 / w.length) * w.length;
  for (let i = reps(future) - 1; i >= 0; i--) x = future[i % future.length] === 'L' ? x / 3 : 1 - x / 3;
  for (let i = reps(past) - 1; i >= 0; i--) y = past[i % past.length] === 'L' ? y / 3 : 1 - y / 3;
  return [x, y];
}
/** The closed orbit that spells the word over and over. */
export function wordOrbit(word: string): Place[] {
  return Array.from(word, (_, i) => {
    const w = word.slice(i) + word.slice(0, i);
    return pointOf(w, [...w].reverse().join(''));
  });
}
/** Strips of starts that stay for n steps, as intervals of x in the unit square. */
export function strips(n: number): [number, number][] {
  let s: [number, number][] = [[0, 1]];
  for (let i = 0; i < n; i++) s = [...s.map(([a, b]): [number, number] => [a / 3, b / 3]), ...s.map(([a, b]): [number, number] => [1 - b / 3, 1 - a / 3])];
  return s.sort((p, q) => p[0] - q[0]);
}
/** The shortest block that the word repeats. */
export function rootWord(word: string): string {
  for (let n = 1; n <= word.length; n++) if (word.length % n === 0 && word.slice(0, n).repeat(word.length / n) === word) return word.slice(0, n);
  return word;
}
/** Number of different closed orbits with exactly n steps in the full horseshoe: 2, 1, 2, 3, 6, 9, … */
export function closedOrbits(n: number): number {
  let points = 2 ** n;
  for (let d = 1; d < n; d++) if (n % d === 0) points -= d * closedOrbits(d);
  return points / n;
}

// ---------------------------------------------------------------------------
// Which words does Hénon's map allow? (Biham and Wenzel, Phys. Rev. Lett. 63, 819, 1989)
// ---------------------------------------------------------------------------

export const HENON_B = 0.3;
/** From this value of a on, every word is spoken (Devaney and Nitecki 1979 prove it for a > (5 + 2√5)(1 + b)²/4). */
export const EVERY_WORD_A = ((5 + 2 * Math.sqrt(5)) * (1 + HENON_B) ** 2) / 4;
export const henon = (a: number, x: number, y: number, b = HENON_B): Place => [1 - a * x * x + y, b * x];
export interface Spoken {
  xs: number[];
  /** Largest amount by which the cycle misses the rule. */
  miss: number;
  /** Stretch factor once round. */
  stretch: number;
}
/** Finds the closed orbit that is on the right for 1 and on the left for 0, or null if none turns up. */
export function speak(word: string, a: number, b = HENON_B): Spoken | null {
  const n = word.length;
  const sign = Array.from(word, (c) => (c === '1' || c === 'R' ? 1 : -1));
  let x = Float64Array.from(sign, (s) => s / Math.sqrt(a));
  const h = 0.03;
  // An artificial flow whose resting states are the closed orbits: the sign of each term picks the side.
  for (let k = 0; k < 6000; k++) {
    let move = 0;
    const next = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const force = 1 - a * x[i] * x[i] + b * x[(i + n - 1) % n] - x[(i + 1) % n];
      next[i] = x[i] + h * sign[i] * force;
      if (!(Math.abs(next[i]) < 10)) return null;
      move = Math.max(move, Math.abs(force));
    }
    x = next;
    if (move < 1e-11) break;
  }
  let miss = 0;
  for (let i = 0; i < n; i++) miss = Math.max(miss, Math.abs(1 - a * x[i] * x[i] + b * x[(i + n - 1) % n] - x[(i + 1) % n]));
  if (miss > 1e-7) return null;
  let m = [1, 0, 0, 1];
  for (let i = 0; i < n; i++) {
    const p = -2 * a * x[i];
    m = [p * m[0] + m[2], p * m[1] + m[3], b * m[0], b * m[1]];
  }
  const t = m[0] + m[3];
  const det = (-b) ** n;
  const root = Math.sqrt(Math.max(0, t * t - 4 * det));
  return { xs: Array.from(x), miss, stretch: Math.max(Math.abs(t + root), Math.abs(t - root)) / 2 };
}
/** All binary words of length n that are not repeats, one for each cycle. */
export function necklaces(n: number): string[] {
  const out: string[] = [];
  for (let k = 0; k < 2 ** n; k++) {
    const w = k.toString(2).padStart(n, '0');
    let least = rootWord(w).length === n;
    for (let i = 1; i < n && least; i++) least = w <= w.slice(i) + w.slice(0, i);
    if (least) out.push(w);
  }
  return out;
}
export const spokenWords = (n: number, a: number): string[] => necklaces(n).filter((w) => speak(w, a) !== null);
/** The cloud of points that Hénon's map settles on, or null if it runs away. */
export function henonCloud(a: number, count: number, b = HENON_B): Float32Array | null {
  const out = new Float32Array(2 * count);
  let [x, y] = [0.1, 0.1];
  for (let i = -200; i < count; i++) {
    [x, y] = henon(a, x, y, b);
    if (!(Math.abs(x) < 100)) return null;
    if (i >= 0) out.set([x, y], 2 * i);
  }
  return out;
}
