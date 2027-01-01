/**
 * Arithmetic on a clock with n numbers, strung with thread: from every number x on the upper ring
 * a thread runs to kx + c on the lower one, counted round the ring. Everything here is exact.
 */
export interface Rule { n: number; k: number; c: number }

const wrap = (a: number, n: number) => ((a % n) + n) % n;
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/** The peg on the lower ring where the thread from x is tied */
export const below = ({ n, k, c }: Rule, x: number) => wrap(k * x + c, n);

/** How many threads each peg of the lower ring holds */
export function held(rule: Rule): number[] {
  const count = new Array<number>(rule.n).fill(0);
  for (let x = 0; x < rule.n; x++) count[below(rule, x)]++;
  return count;
}

/** Pegs of the lower ring with no thread, by formula */
export const bare = ({ n, k }: Rule) => n - n / gcd(n, wrap(k, n));

/** The number that undoes multiplying by k, by Euclid's algorithm, or null if nothing does */
export function inverse(k: number, n: number): number | null {
  if (n === 1) return 0;
  let [r, s, x, y] = [n, wrap(k, n), 0, 1];
  while (s) {
    const q = Math.floor(r / s);
    [r, s, x, y] = [s, r - q * s, y, x - q * y];
  }
  return r === 1 ? wrap(x, n) : null;
}

/** The rule that the sculpture shows upside down, if each lower peg holds just one thread */
export function undo({ n, k, c }: Rule): Rule | null {
  const back = inverse(k, n);
  return back === null ? null : { n, k: back, c: wrap(-back * c, n) };
}

/** Every number of the upper ring whose thread ends at y */
export const sources = (rule: Rule, y: number) => Array.from({ length: rule.n }, (_, x) => x).filter((x) => below(rule, x) === y);

export function isPrime(n: number): boolean {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
}

/** The smallest k above 0 that cannot be undone, or null when there is none */
export function stuck(n: number): number | null {
  for (let k = 1; k < n; k++) if (gcd(n, k) > 1) return k;
  return null;
}

/** The short way round from one angle to another, between −π and π */
export const shortWay = (from: number, to: number) => {
  const d = wrap(to - from, 2 * Math.PI);
  return d > Math.PI ? d - 2 * Math.PI : d;
};
