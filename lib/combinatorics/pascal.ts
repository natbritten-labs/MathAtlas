/** Entries of Pascal's triangle modulo a prime, digit by digit, so that row ten to the twelfth is as easy as row ten. */

/** Digits of n in base p, the largest place first, padded to `width`. */
export function base(n: number, p: number, width = 1): number[] {
  const out: number[] = [];
  for (let v = n; v > 0; v = Math.floor(v / p)) out.unshift(v % p);
  while (out.length < width) out.unshift(0);
  return out;
}

const SMALL: Record<number, number[][]> = {};
const small = (p: number): number[][] =>
  (SMALL[p] ??= Array.from({ length: p }, (_, n) => {
    let c = 1;
    return Array.from({ length: p }, (_, k) => {
      if (k > n) return 0;
      if (k) c = (c * (n - k + 1)) / k;
      return c % p;
    });
  }));

/** C(n, k) modulo the prime p, by the theorem of Lucas. */
export function residue(n: number, k: number, p: number): number {
  if (k < 0 || k > n) return 0;
  const t = small(p);
  let r = 1;
  while (k > 0 && r) {
    const [a, b] = [Math.floor(n / p), Math.floor(k / p)];
    r = (r * t[n - a * p][k - b * p]) % p;
    [n, k] = [a, b];
  }
  return r;
}

/** How often the prime p divides C(n, k): the number of carries when k and n − k are added in base p (Kummer). */
export function carries(n: number, k: number, p: number): number {
  let [a, b] = [k, n - k];
  let carry = 0;
  let c = 0;
  while (a > 0 || b > 0) {
    carry = (a % p) + (b % p) + carry >= p ? 1 : 0;
    c += carry;
    a = Math.floor(a / p);
    b = Math.floor(b / p);
  }
  return c;
}
