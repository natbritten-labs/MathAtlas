/**
 * The Eisenstein integers a + bω, with ω = (−1 + √−3)/2 a cube root of 1. They form a triangular
 * lattice in the complex plane and factor uniquely, which is what makes n = 3 work.
 */
export interface Eis {
  a: number;
  b: number;
}

export const eis = (a: number, b = 0): Eis => ({ a, b });
/** λ = 1 − ω, the prime above 3: 3 = −ω²·λ². */
export const LAMBDA: Eis = { a: 1, b: -1 };
/** The six units 1, 1 + ω, ω, −1, −1 − ω, −ω, in order of angle. */
export const UNITS: readonly Eis[] = [eis(1, 0), eis(1, 1), eis(0, 1), eis(-1, 0), eis(-1, -1), eis(0, -1)];

export const norm = ({ a, b }: Eis): number => a * a - a * b + b * b;
export const mul = (u: Eis, v: Eis): Eis => ({ a: u.a * v.a - u.b * v.b, b: u.a * v.b + u.b * v.a - u.b * v.b });
export const add = (u: Eis, v: Eis): Eis => ({ a: u.a + v.a, b: u.b + v.b });
export const conj = ({ a, b }: Eis): Eis => ({ a: a - b, b: -b || 0 });
export const same = (u: Eis, v: Eis): boolean => u.a === v.a && u.b === v.b;

/** Position in the plane. */
export const toPlane = ({ a, b }: Eis): [number, number] => [a - b / 2, (b * Math.sqrt(3)) / 2];
export function fromPlane(x: number, y: number): Eis {
  const b = Math.round((2 * y) / Math.sqrt(3));
  let best = eis(Math.round(x + b / 2), b);
  let bestD = Infinity;
  for (let db = -1; db <= 1; db++)
    for (let da = -1; da <= 1; da++) {
      const c = eis(Math.round(x + (b + db) / 2) + da, b + db);
      const [px, py] = toPlane(c);
      const d = (px - x) ** 2 + (py - y) ** 2;
      if (d < bestD) [best, bestD] = [c, d];
    }
  return best;
}

/** u / v if it is an Eisenstein integer, else null. */
export function divideExact(u: Eis, v: Eis): Eis | null {
  const n = norm(v);
  if (n === 0) return null;
  const w = mul(u, conj(v));
  return w.a % n === 0 && w.b % n === 0 ? { a: w.a / n || 0, b: w.b / n || 0 } : null;
}

/** How many times λ divides u (u ≠ 0). */
export function lambdaValuation(u: Eis): number {
  let k = 0;
  let w = u;
  for (;;) {
    const q = norm(w) === 0 ? null : divideExact(w, LAMBDA);
    if (!q) return k;
    w = q;
    k++;
  }
}

/** The associate with angle in [0°, 60°): b ≥ 0 and a > b. */
export function canonical(u: Eis): Eis {
  for (const e of UNITS) {
    const w = mul(u, e);
    if (w.b >= 0 && w.a > w.b) return w;
  }
  return u;
}

export interface EisFactorisation {
  unit: Eis;
  primes: { p: Eis; e: number }[];
}

function primeAbove(q: number): Eis {
  for (let b = 0; b * b <= q; b++) for (let a = b + 1; a * a - a * b + b * b <= q; a++) if (a * a - a * b + b * b === q) return eis(a, b);
  throw new Error(`no Eisenstein integer of norm ${q}`);
}

/** Factor a non-zero Eisenstein integer into a unit times canonical primes, in order of norm. */
export function factorEis(u: Eis): EisFactorisation {
  if (norm(u) === 0) throw new RangeError('0 has no factorisation');
  let w = u;
  let n = norm(u);
  const primes: { p: Eis; e: number }[] = [];
  const take = (p: Eis) => {
    let e = 0;
    for (let q = divideExact(w, p); q; q = divideExact(w, p)) {
      w = q;
      e++;
    }
    if (e) primes.push({ p, e });
    n = norm(w);
  };
  for (let q = 2; q * q <= n; q++) {
    if (n % q !== 0) continue;
    if (q % 3 === 2) take(eis(q));
    else {
      const p = primeAbove(q);
      take(p);
      if (q !== 3) take(canonical(conj(p)));
    }
  }
  if (n > 1) take(canonical(w));
  return { unit: w, primes: primes.sort((s, t) => norm(s.p) - norm(t.p) || s.p.b - t.p.b) };
}

export function isEisPrime(u: Eis): boolean {
  const n = norm(u);
  if (n < 2) return false;
  const f = factorEis(u);
  return f.primes.length === 1 && f.primes[0].e === 1;
}

export function formatEis({ a, b }: Eis): string {
  if (b === 0) return String(a).replace('-', '−');
  const w = Math.abs(b) === 1 ? 'ω' : `${Math.abs(b)}ω`;
  if (a === 0) return b < 0 ? `−${w}` : w;
  return `${String(a).replace('-', '−')} ${b < 0 ? '−' : '+'} ${w}`;
}

export interface CubeSplit {
  factors: [Eis, Eis, Eis];
  product: number;
  valuations: number[];
  /** True when the three factors share λ, which happens exactly when 3 divides x + y. */
  shared: boolean;
  /** Each factor's status as a unit times a cube, once the powers of λ are taken out. */
  cubes: boolean[];
}

/** x³ + y³ = (x + y)(x + ωy)(x + ω²y). */
export function splitCubes(x: number, y: number): CubeSplit {
  const factors: [Eis, Eis, Eis] = [eis(x + y), eis(x, y), eis(x - y, -y || 0)];
  const zero = factors.some((f) => norm(f) === 0);
  const valuations = zero ? [0, 0, 0] : factors.map(lambdaValuation);
  const cubes = zero ? [false, false, false] : factors.map((f) => factorEis(f).primes.every(({ p, e }) => norm(p) === 3 || e % 3 === 0));
  return { factors, product: x ** 3 + y ** 3, valuations, shared: valuations.every((v) => v > 0), cubes };
}
