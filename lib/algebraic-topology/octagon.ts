import { reduceWord } from './covers';

/**
 * The disc tiled by regular polygons with 4g sides, 4g at every corner: the universal cover of the surface with
 * g handles. A motion of the hyperbolic plane is z ↦ (αz + β)/(β̄z + ᾱ) with |α|² − |β|² = 1.
 */
export type C = readonly [number, number];
export interface Motion {
  a: C;
  b: C;
}
const mul = (x: C, y: C): C => [x[0] * y[0] - x[1] * y[1], x[0] * y[1] + x[1] * y[0]];
const conj = (x: C): C => [x[0], -x[1]];
const plus = (x: C, y: C): C => [x[0] + y[0], x[1] + y[1]];
const over = (x: C, y: C): C => {
  const n = y[0] * y[0] + y[1] * y[1];
  return [(x[0] * y[0] + x[1] * y[1]) / n, (x[1] * y[0] - x[0] * y[1]) / n];
};
export const STILL: Motion = { a: [1, 0], b: [0, 0] };
export const after = (f: Motion, g: Motion): Motion => tidy({ a: plus(mul(f.a, g.a), mul(f.b, conj(g.b))), b: plus(mul(f.a, g.b), mul(f.b, conj(g.a))) });
export const undo = (f: Motion): Motion => ({ a: conj(f.a), b: [-f.b[0], -f.b[1]] });
export const move = (f: Motion, z: C): C => over(plus(mul(f.a, z), f.b), plus(mul(conj(f.b), z), conj(f.a)));
const tidy = (f: Motion): Motion => {
  const n = Math.sqrt(Math.max(1e-12, f.a[0] ** 2 + f.a[1] ** 2 - f.b[0] ** 2 - f.b[1] ** 2));
  return { a: [f.a[0] / n, f.a[1] / n], b: [f.b[0] / n, f.b[1] / n] };
};
const turn = (t: number): Motion => ({ a: [Math.cos(t / 2), Math.sin(t / 2)], b: [0, 0] });
const slide = (d: number): Motion => ({ a: [Math.cosh(d / 2), 0], b: [Math.sinh(d / 2), 0] });
export const isStill = (f: Motion): boolean => Math.hypot(f.b[0], f.b[1]) < 1e-6 && Math.abs(f.a[1]) < 1e-6;
/** The motion that takes a point to the middle. */
export const centre = (z: C): Motion => tidy({ a: [1, 0], b: [-z[0], -z[1]] });

export interface Tiling {
  g: number;
  sides: number;
  /** Radius of the corners and of the middles of the sides, in the picture. */
  corner: number;
  middle: number;
  /** Letter on each side: 1, 2, −1, −2, 3, 4, −3, −4, … */
  letters: number[];
  /** across[k] takes the home tile to the one beyond side k, side to matching side. */
  across: Motion[];
  /** The word read by going once round a corner. */
  relator: number[];
}
export function tiling(g: number): Tiling {
  const n = 4 * g;
  const letters = Array.from({ length: g }, (_, i) => [2 * i + 1, 2 * i + 2, -(2 * i + 1), -(2 * i + 2)]).flat();
  // Half the polygon's middle angle is π/n and half its corner angle is π/n.
  const inner = Math.acosh(Math.cos(Math.PI / n) / Math.sin(Math.PI / n));
  const outer = Math.acosh(1 / Math.tan(Math.PI / n) ** 2);
  const facing = (k: number) => (2 * Math.PI * (k + 0.5)) / n;
  const partner = letters.map((x) => letters.indexOf(-x));
  const across = letters.map((_, k) => after(after(turn(facing(k)), slide(2 * inner)), after(turn(Math.PI), turn(-facing(partner[k])))));
  // Round a corner: leave over side k; there we came in by its partner, and leave next to it.
  const relator: number[] = [];
  let k = 0;
  do {
    relator.push(letters[k]);
    k = (partner[k] + 1) % n;
  } while (k !== 0 && relator.length < 2 * n);
  return { g, sides: n, corner: Math.tanh(outer / 2), middle: Math.tanh(inner / 2), letters, across, relator };
}
export const letterMotion = (t: Tiling, x: number): Motion => t.across[t.letters.indexOf(x)];
export const wordMotion = (t: Tiling, w: readonly number[]): Motion => w.reduce((m, x) => after(m, letterMotion(t, x)), STILL);

/** Dehn's algorithm (1912): while the word holds more than half of a relator, replace that part by the shorter rest. */
export function dehn(t: Tiling, word: readonly number[]): { steps: { word: number[]; at: number; length: number }[]; trivial: boolean } {
  const n = t.relator.length;
  const twice = [t.relator, t.relator.slice().reverse().map((x) => -x)].map((r) => [...r, ...r]);
  let w = reduceWord(word);
  const steps: { word: number[]; at: number; length: number }[] = [];
  for (;;) {
    let found = false;
    search: for (let len = Math.min(n, w.length); len > n / 2; len--) for (let at = 0; at + len <= w.length; at++) for (const r of twice) for (let s = 0; s < n; s++) {
      let i = 0;
      while (i < len && w[at + i] === r[s + i]) i++;
      if (i < len) continue;
      steps.push({ word: w, at, length: len });
      const rest = Array.from({ length: n - len }, (_, j) => -r[s + n - 1 - j]);
      w = reduceWord([...w.slice(0, at), ...rest, ...w.slice(at + len)]);
      found = true;
      break search;
    }
    if (!found) return { steps: [...steps, { word: w, at: 0, length: 0 }], trivial: w.length === 0 };
  }
}
/** Tiles near the middle: each motion with the shortest word that reaches it. */
export function tilesNear(t: Tiling, radius: number, most: number): { motion: Motion; word: number[] }[] {
  const out: { motion: Motion; word: number[] }[] = [{ motion: STILL, word: [] }];
  const key = (m: Motion) => {
    const z = move(m, [0, 0]);
    return `${Math.round(z[0] * 2e4)},${Math.round(z[1] * 2e4)}`;
  };
  const seen = new Set([key(STILL)]);
  for (let q = 0; q < out.length && out.length < most; q++) for (let k = 0; k < t.sides; k++) {
    const m = after(out[q].motion, t.across[k]);
    const z = move(m, [0, 0]);
    if (Math.hypot(z[0], z[1]) > radius) continue;
    const id = key(m);
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({ motion: m, word: [...out[q].word, t.letters[k]] });
  }
  return out;
}
/** Points along the straight line between two points of the disc. */
export function segment(p: C, q: C, steps: number): C[] {
  const f = centre(p);
  const back = undo(f);
  const w = move(f, q);
  const r = Math.hypot(w[0], w[1]);
  const d = Math.atanh(Math.min(r, 1 - 1e-12));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const s = r > 1e-12 ? Math.tanh((d * i) / steps) / r : 0;
    return move(back, [w[0] * s, w[1] * s]);
  });
}
