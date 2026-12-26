/** Ways into chaos: doubling heard as sound, bursts between calm spells, and two rhythms that lock or fight. */

export const logistic = (r: number, x: number): number => r * x * (1 - x);
/** Where the period first doubles, doubles again and so on, to six places, and where the doublings pile up. */
export const DOUBLINGS = [3, 3.449490, 3.544090, 3.564407, 3.568759, 3.569692] as const;
export const PILE_UP = 3.569945672;
export const WINDOW_THREE = 1 + Math.sqrt(8);

/**
 * A sound made straight from the rule: each value sets the size of one swing of the wave, so that a cycle
 * of length n repeats every n swings. Sinking n-fold in pitch is what doubling sounds like.
 */
export function chaosTone(r: number, seconds: number, rate = 44100, pitch = 440): Float32Array {
  const n = Math.round(seconds * rate);
  const out = new Float32Array(n);
  let x = 0.4;
  for (let i = 0; i < 4000; i++) x = logistic(r, x);
  const swing = rate / pitch;
  let k = -1;
  for (let i = 0; i < n; i++) {
    const at = Math.floor(i / swing);
    while (k < at) {
      x = logistic(r, x);
      k++;
    }
    const p = i / swing - at;
    out[i] = x * Math.sin(Math.PI * p) ** 2 * 2 - 0.0;
  }
  // Take out the average, soften the ends.
  const mean = out.reduce((s, v) => s + v, 0) / n;
  const fade = Math.min(n / 4, rate * 0.02);
  let top = 0;
  for (let i = 0; i < n; i++) {
    out[i] = (out[i] - mean) * Math.min(1, i / fade, (n - 1 - i) / fade);
    top = Math.max(top, Math.abs(out[i]));
  }
  if (top > 0) for (let i = 0; i < n; i++) out[i] *= 0.6 / top;
  return out;
}
/** The settled values, one after another. */
export function settled(r: number, count: number, skip = 4000): number[] {
  let x = 0.4;
  for (let i = 0; i < skip; i++) x = logistic(r, x);
  return Array.from({ length: count }, () => (x = logistic(r, x)));
}
/** Length of the repeating pattern, or null if none up to `most` turns up. */
export function patternLength(r: number, most = 64): number | null {
  const v = settled(r, 2 * most, 60000);
  for (let n = 1; n <= most; n++) {
    let ok = true;
    for (let i = 0; i + n < v.length && ok; i++) ok = Math.abs(v[i] - v[i + n]) < 1e-6;
    if (ok) return n;
  }
  return null;
}
/** Loudness of each frequency up to the pitch itself, from `count` values: index k is k/count of the pitch. */
export function lines(v: readonly number[]): Float64Array {
  const n = v.length;
  const mean = v.reduce((a, b) => a + b, 0) / n;
  const out = new Float64Array(n / 2 + 1);
  for (let k = 0; k <= n / 2; k++) {
    let [c, s] = [0, 0];
    for (let i = 0; i < n; i++) {
      const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n);
      c += w * (v[i] - mean) * Math.cos((2 * Math.PI * k * i) / n);
      s += w * (v[i] - mean) * Math.sin((2 * Math.PI * k * i) / n);
    }
    out[k] = (2 * Math.hypot(c, s)) / n;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Intermittency: just before the window of period three (Pomeau and Manneville, Commun. Math. Phys. 74, 189, 1980)
// ---------------------------------------------------------------------------

export interface Spells {
  values: Float64Array;
  /** 1 where the last three steps nearly repeat the three before. */
  calm: Uint8Array;
  /** Average length of a calm spell, in steps, and how many ended. */
  mean: number;
  count: number;
  longest: number;
}
export function spells(gap: number, steps: number, seed = 0.3): Spells {
  const r = WINDOW_THREE - gap;
  const values = new Float64Array(steps);
  const calm = new Uint8Array(steps);
  let x = seed;
  for (let i = 0; i < 500; i++) x = logistic(r, x);
  let run = 0;
  let sum = 0;
  let count = 0;
  let longest = 0;
  for (let i = 0; i < steps; i++) {
    x = logistic(r, x);
    values[i] = x;
    calm[i] = i >= 3 && Math.abs(x - values[i - 3]) < 0.02 ? 1 : 0;
    if (calm[i]) run++;
    else {
      if (run >= 6) {
        sum += run;
        count++;
        longest = Math.max(longest, run);
      }
      run = 0;
    }
  }
  return { values, calm, mean: count ? sum / count : 0, count, longest: Math.max(longest, run) };
}

// ---------------------------------------------------------------------------
// Two rhythms: a push of its own beat acting on something that turns by itself (Arnold's tongues)
// ---------------------------------------------------------------------------

/** One push. `drive` is the free turn per push, `K` how hard the pull is; no wrapping. */
export const circleStep = (x: number, drive: number, K: number): number => x + drive - (K / (2 * Math.PI)) * Math.sin(2 * Math.PI * x);
/** Average turn per push. */
export function winding(drive: number, K: number, steps = 400, settle = 200, start = 0.2): number {
  let x = start;
  for (let i = 0; i < settle; i++) x = circleStep(x, drive, K);
  const from = x;
  for (let i = 0; i < steps; i++) x = circleStep(x, drive, K);
  return (x - from) / steps;
}
export function circleExponent(drive: number, K: number, steps = 1500, settle = 300, start = 0.2): number {
  let x = start;
  let sum = 0;
  for (let i = 0; i < settle + steps; i++) {
    if (i >= settle) sum += Math.log(Math.max(1e-12, Math.abs(1 - K * Math.cos(2 * Math.PI * x))));
    x = circleStep(x, drive, K);
  }
  return sum / steps;
}
export interface Lock {
  p: number;
  q: number;
}
/** The simplest whole-number rhythm p : q that the motion settles into, or null. */
export function lockOf(drive: number, K: number, most = 24): Lock | null {
  let x = 0.2;
  for (let i = 0; i < 6000; i++) {
    x = circleStep(x, drive, K);
    x -= Math.floor(x);
  }
  const from = x;
  let y = x;
  for (let q = 1; q <= most; q++) {
    y = circleStep(y, drive, K);
    const p = Math.round(y - from);
    if (Math.abs(y - from - p) < 1e-6) return { p, q };
  }
  return null;
}
/** Width of the tongue in which one turn per q pushes … p : q is held, at a given pull; by bisection. */
export function tongue(p: number, q: number, K: number): [number, number] | null {
  // Smallest and largest net drift over a grid of angles tells which side of the tongue we are on.
  const reach = (drive: number): [number, number] => {
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < 200; i++) {
      let x = i / 200;
      for (let k = 0; k < q; k++) x = circleStep(x, drive, K);
      const d = x - i / 200 - p;
      lo = Math.min(lo, d);
      hi = Math.max(hi, d);
    }
    return [lo, hi];
  };
  const edge = (side: 0 | 1): number => {
    let [a, b] = [p / q - 0.6, p / q + 0.6];
    for (let i = 0; i < 50; i++) {
      const m = (a + b) / 2;
      const [lo, hi] = reach(m);
      // Left edge: the largest drift first reaches zero. Right edge: the smallest leaves it.
      if (side === 0 ? hi < 0 : lo < 0) a = m;
      else b = m;
    }
    return (a + b) / 2;
  };
  const [a, b] = [edge(0), edge(1)];
  return b > a ? [a, b] : null;
}
