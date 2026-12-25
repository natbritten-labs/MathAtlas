/** Numbers x + y√−d, where factorisation sometimes comes apart, and Hilbert's numbers 1, 5, 9, 13, … */

/** x + y√−d as [x, y]. */
export type Z = readonly [number, number];
export const normZ = (d: number, [x, y]: Z): number => x * x + d * y * y;
export const mulZ = (d: number, [a, b]: Z, [x, y]: Z): Z => [a * x - d * b * y, a * y + b * x];

/** z ⁄ w when it comes out whole, else null. */
export function divideZ(d: number, z: Z, w: Z): Z | null {
  const n = normZ(d, w);
  const [x, y] = mulZ(d, z, [w[0], -w[1]]);
  return n && x % n === 0 && y % n === 0 ? [x / n || 0, y / n || 0] : null;
}

/** All numbers of a given norm, up to sign: x ≥ 0, and y > 0 when x = 0. */
export function ofNorm(d: number, n: number): Z[] {
  const out: Z[] = [];
  for (let y = 0; d * y * y <= n; y++) {
    const x = Math.round(Math.sqrt(n - d * y * y));
    if (x * x + d * y * y !== n) continue;
    out.push([x, y]);
    if (x && y) out.push([x, -y]);
  }
  return out;
}

/** The representative of ±z (and, for d = 1, ±iz) used in lists. */
function standard(d: number, [x, y]: Z): Z {
  if (d === 1) {
    for (let i = 0; i < 4 && !(x > 0 && y >= 0); i++) [x, y] = [-y || 0, x];
    return [x, y];
  }
  return x < 0 || (x === 0 && y < 0) ? [-x || 0, -y || 0] : [x, y];
}

function divisorsZ(d: number, z: Z): Z[] {
  const n = normZ(d, z);
  const out = new Map<string, Z>();
  for (let m = 2; m * m <= n; m++) {
    if (n % m) continue;
    for (const w of ofNorm(d, m)) {
      const s = standard(d, w);
      if (divideZ(d, z, s)) out.set(s.join(), s);
    }
  }
  return [...out.values()];
}

/** Whether z cannot be split into two numbers that are both bigger than a unit. */
export const isAtom = (d: number, z: Z): boolean => normZ(d, z) > 1 && divisorsZ(d, z).length === 0;

/** Every factorisation of z into unsplittable numbers, up to order and units. */
export function factorisationsZ(d: number, z: Z): Z[][] {
  const memo = new Map<string, Z[][]>();
  const size = (a: Z, b: Z) => normZ(d, a) - normZ(d, b) || a[0] - b[0] || a[1] - b[1];
  const solve = (w: Z): Z[][] => {
    const s = standard(d, w);
    const key = s.join();
    const known = memo.get(key);
    if (known) return known;
    const splits = divisorsZ(d, s);
    const all = new Map<string, Z[]>();
    if (!splits.length) all.set(key, [s]);
    for (const a of splits) {
      if (!isAtom(d, a)) continue;
      for (const rest of solve(divideZ(d, s, a)!)) {
        const list = [a, ...rest].sort(size);
        all.set(list.map((v) => v.join()).join(' '), list);
      }
    }
    memo.set(key, [...all.values()]);
    return memo.get(key)!;
  };
  return normZ(d, z) > 1 ? solve(z) : [];
}

/** The largest value of N(z − nearest whole point) over the cell of x + y√−d: Euclid's algorithm works by rounding when it is below 1. */
export const worstGap = (d: number): number => (1 + d) / 4;

export const showZ = (d: number, [x, y]: Z): string => {
  const root = d === 1 ? 'i' : `√−${d}`;
  const im = Math.abs(y) === 1 ? root : `${Math.abs(y)}${root}`;
  if (!y) return String(x).replace('-', '−');
  if (!x) return `${y < 0 ? '−' : ''}${im}`;
  return `${String(x).replace('-', '−')} ${y < 0 ? '−' : '+'} ${im}`;
};

/* ------------------------------------------------------------- Hilbert's numbers */

const hilbertDivisors = (n: number): number[] => {
  const out: number[] = [];
  for (let d = 5; d * d <= n; d += 4) if (n % d === 0) out.push(d);
  return out;
};
/** A number 1 mod 4 that is not a product of two smaller ones of the same kind. */
export const isHilbertPrime = (n: number): boolean => n > 1 && n % 4 === 1 && hilbertDivisors(n).length === 0;

/** Every way to write n ≡ 1 mod 4 as a product of Hilbert primes, smallest first. */
export function hilbertFactorisations(n: number, least = 5): number[][] {
  if (n === 1) return [[]];
  const out: number[][] = n >= least && isHilbertPrime(n) ? [[n]] : [];
  for (const d of hilbertDivisors(n)) {
    if (d < least || !isHilbertPrime(d)) continue;
    for (const rest of hilbertFactorisations(n / d, d)) out.push([d, ...rest]);
  }
  return out;
}
