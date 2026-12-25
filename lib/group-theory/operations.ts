/** Rules for combining the numbers 0 … n − 1 that need not make a group, for testing the associative law. */
export interface Operation {
  n: number;
  table: Uint8Array;
  names: string[];
}
const make = (n: number, f: (a: number, b: number) => number, names?: string[]): Operation => ({
  n, table: Uint8Array.from({ length: n * n }, (_, i) => f(Math.floor(i / n), i % n)), names: names ?? Array.from({ length: n }, (_, i) => String(i)),
});
/** pa + qb + rab, keeping the remainder modulo n. */
export const formula = (n: number, p: number, q: number, r: number) => make(n, (a, b) => (p * a + q * b + r * a * b) % n);
export const larger = (n: number) => make(n, Math.max);
/** Halfway between, rounded down. */
export const middle = (n: number) => make(n, (a, b) => Math.floor((a + b) / 2));
/** The winner of a round of rock, paper, scissors; a draw keeps the hand. */
export const rockPaperScissors = () => make(3, (a, b) => (a === b ? a : (a + 1) % 3 === b ? b : a), ['rock', 'paper', 'scissors']);

type Signed = [number, number];
/**
 * Products of the units 1, e₁, … of the quaternions (dimension 4) and octonions (dimension 8), by the
 * Cayley–Dickson doubling: (a, b)(c, d) = (ac − d*b, da + bc*).
 */
function unitProduct(dim: number, i: number, j: number): Signed {
  if (dim === 1) return [0, 1];
  const h = dim / 2;
  const star = (k: number) => (k === 0 ? 1 : -1);
  const [a, c] = [i % h, j % h];
  if (i < h && j < h) return unitProduct(h, a, c);
  if (i < h) {
    // (a, 0)(0, d) = (0, da)
    const [k, s] = unitProduct(h, c, a);
    return [k + h, s];
  }
  if (j < h) {
    // (0, b)(c, 0) = (0, b c*)
    const [k, s] = unitProduct(h, a, c);
    return [k + h, s * star(c)];
  }
  // (0, b)(0, d) = (−d* b, 0)
  const [k, s] = unitProduct(h, c, a);
  return [k, -s * star(c)];
}
/** The units and their negatives: 1, −1, e₁, −e₁, … */
export function units(dim: 4 | 8): Operation {
  const base = dim === 4 ? ['1', 'i', 'j', 'k'] : ['1', ...Array.from({ length: 7 }, (_, k) => `e_${k + 1}`)];
  return make(2 * dim, (a, b) => {
    const [k, s] = unitProduct(dim, a >> 1, b >> 1);
    return 2 * k + (s * (a & 1 ? -1 : 1) * (b & 1 ? -1 : 1) < 0 ? 1 : 0);
  }, base.flatMap((x) => [x, `−${x}`]));
}

/** The triples (a, b, c) for which (ab)c and a(bc) differ, each as a·n² + b·n + c. */
export function failures({ n, table }: Operation): number[] {
  const out: number[] = [];
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) for (let c = 0; c < n; c++) {
    if (table[table[a * n + b] * n + c] !== table[a * n + table[b * n + c]]) out.push((a * n + b) * n + c);
  }
  return out;
}
/** Whether every row and every column has each element once. */
export function isLatin({ n, table }: Operation): boolean {
  for (let a = 0; a < n; a++) {
    const row = new Set<number>();
    const col = new Set<number>();
    for (let b = 0; b < n; b++) {
      row.add(table[a * n + b]);
      col.add(table[b * n + a]);
    }
    if (row.size < n || col.size < n) return false;
  }
  return true;
}
