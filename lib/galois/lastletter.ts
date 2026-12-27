/**
 * The question of Galois's last letter: shuffle ∞, 0, 1, …, p − 1 by x → (ax + b)/(cx + d) with ad − bc a nonzero
 * square modulo p. Can the p + 1 signs be paired up so that the pairing takes only p shapes? The point ∞ is the number p.
 */
export const LETTER_PRIMES = [5, 7, 11, 13, 17] as const;
/** partner[x] is the sign that x is paired with. */
export type Pairing = readonly number[];

export const inverse = (x: number, p: number): number => { for (let y = 1; y < p; y++) if ((x * y) % p === 1) return y; return 0; };
export const squares = (p: number): number[] => [...new Set(Array.from({ length: p - 1 }, (_, i) => ((i + 1) ** 2) % p))].sort((a, b) => a - b);
/** The smallest number whose powers are all the nonzero squares. */
export function squareRoot(p: number): number {
  return squares(p).find((g) => { let [x, k] = [g, 1]; while (x !== 1) { x = (x * g) % p; k++; } return k === (p - 1) / 2; })!;
}
export type Move = 'shift' | 'stretch' | 'turn';
/** Where each sign goes under x → x + 1, x → gx and x → −1/x. */
export function moveOf(p: number, m: Move): number[] {
  const g = squareRoot(p);
  return Array.from({ length: p + 1 }, (_, x) => {
    if (m === 'shift') return x === p ? p : (x + 1) % p;
    if (m === 'stretch') return x === p ? p : (g * x) % p;
    return x === p ? 0 : x === 0 ? p : (p - inverse(x, p)) % p;
  });
}
export const MOVES: Move[] = ['shift', 'stretch', 'turn'];
export function movePairing(a: Pairing, s: readonly number[]): number[] {
  const out = new Array<number>(a.length);
  a.forEach((y, x) => { out[s[x]] = s[y]; });
  return out;
}
/** ∞ with 0, and every square q with aq. For p = 7 and 11 the letter lists these pairs, and for 5 its rule gives them. */
export function linked(p: number, a: number): number[] | null {
  const out = new Array<number>(p + 1).fill(-1);
  [out[p], out[0]] = [0, p];
  for (const q of squares(p)) { const b = (a * q) % p; if (out[q] !== -1 && out[q] !== b) return null; if (out[b] !== -1 && out[b] !== q) return null; out[q] = b; out[b] = q; }
  return out.includes(-1) ? null : out;
}
const byHand = (p: number, pairs: readonly [number, number][]) => { const out = new Array<number>(p + 1); for (const [a, b] of pairs) { out[a] = b; out[b] = a; } return out; };
const LISTED: Record<number, [number, number][]> = {
  5: [[5, 0], [1, 4], [2, 3]],
  7: [[7, 0], [1, 3], [2, 6], [4, 5]],
  11: [[11, 0], [1, 2], [3, 6], [4, 8], [5, 10], [9, 7]],
};
/** The pairing in the letter, and for larger primes the one of the same kind with the fewest shapes. */
export function firstPairing(p: number): number[] {
  if (LISTED[p]) return byHand(p, LISTED[p]);
  let best: number[] | null = null;
  let fewest = Infinity;
  for (let a = 2; a < p; a++) { const l = linked(p, a); if (l) { const k = shapes(p, l).list.length; if (k < fewest) [best, fewest] = [l, k]; } }
  return best!;
}
/** All shapes that a pairing takes, the pairing itself first, and for each move the shape that each of them goes to. */
export function shapes(p: number, a: Pairing): { list: number[][]; go: Record<Move, number[]> } {
  const steps = MOVES.map((m) => moveOf(p, m));
  const list = [[...a]];
  const at = new Map([[a.join(), 0]]);
  const go: Record<Move, number[]> = { shift: [], stretch: [], turn: [] };
  for (let i = 0; i < list.length; i++) {
    steps.forEach((s, k) => {
      const b = movePairing(list[i], s);
      const key = b.join();
      if (!at.has(key)) { at.set(key, list.length); list.push(b); }
      go[MOVES[k]].push(at.get(key)!);
    });
  }
  return { list, go };
}
/** x is to be paired with y. The two that are left over are paired with each other. */
export function pairUp(a: Pairing, x: number, y: number): number[] {
  if (x === y || a[x] === y) return [...a];
  const out = [...a];
  const [u, v] = [a[x], a[y]];
  [out[x], out[y], out[u], out[v]] = [y, x, v, u];
  return out;
}
/** The number of members of the group: (p − 1)p(p + 1)/2. */
export const letterOrder = (p: number): number => ((p - 1) * p * (p + 1)) / 2;
