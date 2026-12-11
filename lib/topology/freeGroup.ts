/**
 * Loops and their words.
 *
 * In the plane with punctures p₁, …, pₙ, draw a ray straight up from each puncture. A loop based
 * below them all crosses these rays in some order; reading the crossings off as letters (xᵢ when
 * crossing ray i from right to left, which is the direction of an anticlockwise turn round pᵢ, and
 * xᵢ⁻¹ the other way) gives a word in the free group on n letters. Two loops are homotopic exactly
 * when their words agree after free reduction (cancelling xx⁻¹ and x⁻¹x). The same bookkeeping on
 * the square's edges gives words on the torus, where the letters commute.
 */
import type { Pt } from './plane-curves';

export interface Gen {
  /** Generator index, 0-based. */
  g: number;
  e: 1 | -1;
}
export type FWord = Gen[];

const MAX_WORD = 400;
export const LETTERS = ['a', 'b', 'c', 'd'];

export function formatF(w: FWord, letters = LETTERS): string {
  if (!w.length) return 'e';
  // Group runs: aaa → a³.
  const out: string[] = [];
  const sup = (n: number) => String(n).replace(/[0-9]/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]);
  let k = 0;
  while (k < w.length) {
    let j = k;
    while (j < w.length && w[j].g === w[k].g && w[j].e === w[k].e) j++;
    const n = j - k;
    const base = letters[w[k].g] ?? `x${w[k].g + 1}`;
    out.push(w[k].e === 1 ? (n === 1 ? base : `${base}${sup(n)}`) : `${base}⁻${n === 1 ? '¹' : sup(n)}`);
    k = j;
  }
  return out.join('');
}

/** Free reduction by a stack. */
export function freeReduce(w: FWord): FWord {
  const out: FWord = [];
  for (const x of w) {
    const top = out[out.length - 1];
    if (top && top.g === x.g && top.e !== x.e) out.pop();
    else out.push(x);
  }
  return out;
}

/** The reduction one cancellation at a time: each step removes the leftmost cancelling pair. */
export function reductionSteps(w: FWord, cap = 60): { word: FWord; cancelAt: number }[] {
  const steps: { word: FWord; cancelAt: number }[] = [];
  let cur = w.slice();
  for (let guard = 0; guard < cap; guard++) {
    const k = cur.findIndex((x, i) => i + 1 < cur.length && cur[i + 1].g === x.g && cur[i + 1].e !== x.e);
    steps.push({ word: cur, cancelAt: k });
    if (k < 0) break;
    cur = [...cur.slice(0, k), ...cur.slice(k + 2)];
  }
  return steps;
}

export const sameWord = (a: FWord, b: FWord) => a.length === b.length && a.every((x, i) => x.g === b[i].g && x.e === b[i].e);

/** Exponent sum of each generator: the abelianisation, here the winding number round each puncture. */
export function exponentSums(w: FWord, n: number): number[] {
  const s = new Array<number>(n).fill(0);
  for (const x of w) if (x.g < n) s[x.g] += x.e;
  return s;
}

export function parseF(text: string): FWord | null {
  const w: FWord = [];
  const s = text.replace(/\s+/g, '');
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    const lower = ch.toLowerCase();
    const g = LETTERS.indexOf(lower);
    if (g < 0) return null;
    let e: 1 | -1 = ch === lower ? 1 : -1;
    i++;
    const m = s.slice(i).match(/^(⁻¹|\^-1|')/);
    if (m) {
      e = e === 1 ? -1 : 1;
      i += m[0].length;
    }
    w.push({ g, e });
  }
  return w;
}

export interface Crossing {
  at: Pt;
  gen: Gen;
}

/**
 * The word of a closed polygonal loop in the plane punctured at `punctures`, read from its
 * crossings of the upward rays. The loop is closed by joining its last point to its first.
 * A crossing is counted when the loop passes from x < pₓ to x ≥ pₓ or back (a half-open rule, so a
 * vertex exactly on a ray is counted once), above the puncture.
 */
export function loopWord(loop: readonly Pt[], punctures: readonly Pt[]): { word: FWord; crossings: Crossing[] } {
  const crossings: (Crossing & { t: number; seg: number })[] = [];
  const n = loop.length;
  for (let k = 0; k < n; k++) {
    const a = loop[k];
    const b = loop[(k + 1) % n];
    punctures.forEach((p, g) => {
      const sa = a[0] >= p[0];
      const sb = b[0] >= p[0];
      if (sa === sb) return;
      const t = (p[0] - a[0]) / (b[0] - a[0]);
      const y = a[1] + t * (b[1] - a[1]);
      if (y <= p[1]) return;
      // Moving right to left across the ray is anticlockwise round the puncture.
      crossings.push({ at: [p[0], y], gen: { g, e: sa && !sb ? 1 : -1 }, t, seg: k });
      if (crossings.length > MAX_WORD * 2) return;
    });
  }
  crossings.sort((u, v) => u.seg - v.seg || u.t - v.t);
  const list = crossings.slice(0, MAX_WORD);
  return { word: list.map((c) => c.gen), crossings: list.map(({ at, gen }) => ({ at, gen })) };
}

/**
 * A tidy loop for a given word: from the base, out to each puncture in turn, once round it
 * (anticlockwise for xᵢ, clockwise for xᵢ⁻¹) and back. Used for the example loops.
 */
export function lassoLoop(word: FWord, punctures: readonly Pt[], base: Pt, radius = 0.13): Pt[] {
  const out: Pt[] = [base];
  word.forEach((x, k) => {
    const p = punctures[x.g];
    if (!p) return;
    // Approach from below, slightly offset so successive lassos do not lie on top of each other.
    const off = 0.025 * ((k % 5) - 2);
    const r = radius + 0.012 * (k % 4);
    const start: Pt = [p[0] + off, p[1] - r];
    out.push([base[0] + off, base[1]], start);
    const steps = 28;
    for (let i = 1; i <= steps; i++) {
      const a = -Math.PI / 2 + x.e * ((2 * Math.PI * i) / steps);
      out.push([p[0] + off + r * Math.cos(a), p[1] + r * Math.sin(a)]);
    }
    out.push([base[0] + off, base[1]]);
  });
  out.push(base);
  return out;
}

/** The word on the torus of a path in the plane covering it (units of one square), from its crossings of the grid lines. */
export function torusWord(path: readonly Pt[]): { word: FWord; m: number; n: number } {
  const events: { t: number; seg: number; gen: Gen }[] = [];
  for (let k = 0; k + 1 < path.length; k++) {
    const a = path[k];
    const b = path[k + 1];
    for (const axis of [0, 1] as const) {
      const lo = Math.min(a[axis], b[axis]);
      const hi = Math.max(a[axis], b[axis]);
      for (let L = Math.ceil(lo); L <= Math.floor(hi); L++) {
        if (a[axis] === b[axis]) continue;
        // Half-open: count a line when the path goes from below it to at-or-above it, or back.
        const before = a[axis] >= L;
        const after = b[axis] >= L;
        if (before === after) continue;
        const t = (L - a[axis]) / (b[axis] - a[axis]);
        events.push({ t, seg: k, gen: { g: axis, e: after ? 1 : -1 } });
      }
    }
  }
  events.sort((u, v) => u.seg - v.seg || u.t - v.t);
  const word = events.slice(0, MAX_WORD).map((e) => e.gen);
  const [m, n] = exponentSums(word, 2);
  return { word, m, n };
}

/** Unit steps for a and b in the drawing of the tree. */
const DIRS: Pt[] = [
  [1, 0],
  [0, 1],
];

/** Where the vertex for a reduced word sits: a step right for a, up for b, left for a⁻¹, down for b⁻¹, halving-ish each level. */
export function treePosition(w: FWord, first = 0.48, ratio = 0.47): Pt {
  let x = 0;
  let y = 0;
  let len = first;
  for (const g of w) {
    const d = DIRS[g.g];
    x += g.e * d[0] * len;
    y += g.e * d[1] * len;
    len *= ratio;
  }
  return [x, y];
}

/** All reduced words in a, b up to a depth (1 + 4 + 12 + … vertices). */
export function reducedWords(depth: number): FWord[] {
  const out: FWord[] = [[]];
  let layer: FWord[] = [[]];
  for (let d = 0; d < depth; d++) {
    const next: FWord[] = [];
    for (const w of layer) {
      const last = w[w.length - 1];
      for (const g of [0, 1])
        for (const e of [1, -1] as const) {
          if (last && last.g === g && last.e === -e) continue;
          next.push([...w, { g, e }]);
        }
    }
    out.push(...next);
    layer = next;
  }
  return out;
}

/**
 * The lift of a word to the tree: the walk from the root, one edge per letter, going back along an
 * edge when a letter cancels the previous one. Returns the vertices visited.
 */
export function liftToTree(w: FWord): FWord[] {
  const visits: FWord[] = [[]];
  let cur: FWord = [];
  for (const x of w) {
    const last = cur[cur.length - 1];
    cur = last && last.g === x.g && last.e !== x.e ? cur.slice(0, -1) : [...cur, x];
    visits.push(cur);
  }
  return visits;
}
