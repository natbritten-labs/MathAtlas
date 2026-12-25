/**
 * Permutations of 0, 1, …, n − 1.
 *
 * THE CONVENTION, used everywhere in this module: products are read from left to right, so `ab` means
 * "do a, then b". A permutation p sends the thing in place i to place p[i], and
 *
 *     compose(a, b)[i] = b[a[i]].
 *
 * With this reading a word is a list of instructions in the order they are carried out, which is also
 * how cube notation works, and how a path in a Cayley diagram is walked: from the vertex g, the arrow
 * for s goes to gs. For rotation matrices acting on columns it means M(ab) = M(b) M(a).
 */
export type Perm = readonly number[];

export const identity = (n: number): number[] => Array.from({ length: n }, (_, i) => i);

/** Do a, then b. */
export function compose(a: Perm, b: Perm): number[] {
  const out = new Array<number>(a.length);
  for (let i = 0; i < a.length; i++) out[i] = b[a[i]];
  return out;
}

/** Several in a row, the first one first. */
export const composeAll = (n: number, ps: readonly Perm[]): number[] => ps.reduce<number[]>((acc, p) => compose(acc, p), identity(n));

export function inverse(p: Perm): number[] {
  const out = new Array<number>(p.length);
  for (let i = 0; i < p.length; i++) out[p[i]] = i;
  return out;
}

/** g, then x, then g undone: g x g⁻¹. */
export const conjugate = (x: Perm, g: Perm): number[] => compose(compose(g, x), inverse(g));

/** a, b, a undone, b undone: a b a⁻¹ b⁻¹. */
export const commutator = (a: Perm, b: Perm): number[] => compose(compose(a, b), compose(inverse(a), inverse(b)));

export const isIdentity = (p: Perm) => p.every((v, i) => v === i);
export const samePerm = (a: Perm, b: Perm) => a.length === b.length && a.every((v, i) => v === b[i]);
export const isPerm = (p: readonly number[]) => {
  const seen = new Set(p);
  return seen.size === p.length && p.every((v) => Number.isInteger(v) && v >= 0 && v < p.length);
};

/** The cycles of length two or more, each starting at its smallest member. Pass true to keep the fixed points too. */
export function cycles(p: Perm, fixed = false): number[][] {
  const seen = new Uint8Array(p.length);
  const out: number[][] = [];
  for (let i = 0; i < p.length; i++) {
    if (seen[i]) continue;
    const c: number[] = [];
    for (let j = i; !seen[j]; j = p[j]) {
      seen[j] = 1;
      c.push(j);
    }
    if (fixed || c.length > 1) out.push(c);
  }
  return out;
}

/** Cycle lengths from longest to shortest, fixed points included. */
export const cycleType = (p: Perm): number[] => cycles(p, true).map((c) => c.length).sort((a, b) => b - a);

/** Even is 1, odd is −1. A cycle of length k takes k − 1 swaps. */
export const sign = (p: Perm): 1 | -1 => (cycles(p).reduce((s, c) => s + c.length - 1, 0) % 2 === 0 ? 1 : -1);

export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
export const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;
/** How many times p must be repeated to do nothing. */
export const permOrder = (p: Perm): number => cycles(p).reduce((m, c) => lcm(m, c.length), 1);

export function power(p: Perm, k: number): number[] {
  const out = new Array<number>(p.length);
  for (const c of cycles(p, true)) {
    const shift = ((k % c.length) + c.length) % c.length;
    c.forEach((v, i) => (out[v] = c[(i + shift) % c.length]));
  }
  return out;
}

/** "(1 2 3)(4 5)", counting from 1; the identity is "e". */
export function cycleText(p: Perm, names?: readonly string[]): string {
  const cs = cycles(p);
  return cs.length ? cs.map((c) => `(${c.map((i) => names?.[i] ?? i + 1).join(' ')})`).join('') : 'e';
}

/**
 * Read cycle notation such as "(1 2 3)(4 5)" or "(1,2)". Cycles that share a number are carried out
 * one after another, from the left. "e" and "()" are the identity.
 */
export function parseCycles(text: string, maxPoint = 12): { cycles: number[][]; degree: number } | { error: string } {
  const s = text.trim();
  if (!s) return { error: 'Type a permutation such as (1 2 3)(4 5).' };
  if (/^(e|id|1|\(\s*\))$/i.test(s)) return { cycles: [], degree: 1 };
  if (!/^(\([\d\s,]*\)\s*)+$/.test(s)) return { error: 'Write cycles in brackets, such as (1 2 3)(4 5).' };
  const out: number[][] = [];
  let degree = 1;
  for (const [, inside] of s.matchAll(/\(([^)]*)\)/g)) {
    const c = inside.split(/[\s,]+/).filter(Boolean).map(Number);
    for (const v of c) {
      if (v < 1 || v > maxPoint) return { error: `Use the numbers 1 to ${maxPoint}.` };
      degree = Math.max(degree, v);
    }
    if (new Set(c).size !== c.length) return { error: `A number appears twice in (${inside.trim()}).` };
    if (c.length > 1) out.push(c.map((v) => v - 1));
  }
  return { cycles: out, degree };
}

export function fromCycles(cs: readonly (readonly number[])[], n: number): number[] {
  return composeAll(n, cs.map((c) => {
    const p = identity(n);
    c.forEach((v, i) => (p[v] = c[(i + 1) % c.length]));
    return p;
  }));
}

/** A small seeded generator, so that "random" demos start the same for everyone. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled(n: number, random: () => number): number[] {
  const p = identity(n);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  return p;
}
