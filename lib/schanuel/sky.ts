/**
 * The algebraic numbers as a sky. Every whole-number polynomial up to a chosen degree and size of coefficient
 * is solved (Aberth's method, in doubles), and each root is a star whose brightness falls with the polynomial's
 * height. For the deep dives, where listing every polynomial is hopeless, lattice reduction finds the ones that
 * matter near a chosen point and Newton's method places their roots to hundreds of digits.
 */
import { type Ball, type CBall, NeedMoreDigits, Reals } from './ball';
import { huntRelation } from './lattice';
import { absBig, gcdBig } from './rational';

const B0 = BigInt(0);
const B1 = BigInt(1);
const B12 = BigInt(12);
const B60 = BigInt(60);

export interface Stars {
  /** x, y pairs. */
  at: Float32Array;
  /** Index into `polys` for each star. */
  of: Uint32Array;
  /** Coefficients, constant term first, `degree + 1` to a polynomial. */
  polys: Int8Array;
  degree: number;
  /** Roots found, and polynomials solved. */
  count: number;
  solved: number;
  /** Polynomials the root finder gave up on. */
  failed: number;
}

export const SIZES: Record<number, number> = { 1: 60, 2: 20, 3: 7, 4: 4, 5: 2, 6: 2, 7: 1, 8: 1 };

/** All roots of a real polynomial, constant term first, leading coefficient nonzero. Null if they do not settle. */
export function rootsOf(p: ArrayLike<number>, n = p.length - 1): Float64Array | null {
  const z = new Float64Array(2 * n);
  if (n < 1) return z;
  if (n === 1) {
    z[0] = -p[0] / p[1] + 0;
    return z;
  }
  if (n === 2) {
    const [c, b, a] = [p[0], p[1], p[2]];
    const disc = b * b - 4 * a * c;
    if (disc >= 0) {
      const q = -0.5 * (b + (b < 0 ? -1 : 1) * Math.sqrt(disc));
      z[0] = q / a + 0;
      z[2] = q ? c / q + 0 : 0;
    } else {
      z[0] = z[2] = -b / (2 * a) + 0;
      z[1] = Math.sqrt(-disc) / (2 * a);
      z[3] = -z[1];
    }
    return z;
  }
  let radius = 0;
  for (let k = 0; k < n; k++) radius = Math.max(radius, Math.pow(Math.abs(p[k] / p[n]), 1 / (n - k)));
  radius = radius || 1e-3;
  for (let k = 0; k < n; k++) {
    z[2 * k] = 0.9 * radius * Math.cos((2 * Math.PI * k) / n + 0.41);
    z[2 * k + 1] = 0.9 * radius * Math.sin((2 * Math.PI * k) / n + 0.41);
  }
  for (let round = 0; round < 120; round++) {
    let largest = 0;
    for (let k = 0; k < n; k++) {
      const [x, y] = [z[2 * k], z[2 * k + 1]];
      let [fr, fi, dr, di] = [p[n], 0, 0, 0];
      for (let j = n - 1; j >= 0; j--) {
        [dr, di] = [dr * x - di * y + fr, dr * y + di * x + fi];
        [fr, fi] = [fr * x - fi * y + p[j], fr * y + fi * x];
      }
      if (fr === 0 && fi === 0) continue;
      const s = dr * dr + di * di;
      if (s === 0) {
        z[2 * k] += 1e-3 * radius;
        largest = 1;
        continue;
      }
      const [wr, wi] = [(fr * dr + fi * di) / s, (fi * dr - fr * di) / s];
      let [sr, si] = [0, 0];
      for (let j = 0; j < n; j++) {
        if (j === k) continue;
        const [a, b] = [x - z[2 * j], y - z[2 * j + 1]];
        const q = a * a + b * b;
        if (q > 0) {
          sr += a / q;
          si -= b / q;
        }
      }
      const [ur, ui] = [1 - (wr * sr - wi * si), -(wr * si + wi * sr)];
      const u = ur * ur + ui * ui || 1e-300;
      const [mr, mi] = [(wr * ur + wi * ui) / u, (wi * ur - wr * ui) / u];
      z[2 * k] = x - mr;
      z[2 * k + 1] = y - mi;
      largest = Math.max(largest, Math.hypot(mr, mi) / (Math.hypot(x, y) + 1e-9 * radius));
    }
    if (largest < 1e-13) return z;
    if (round > 60 && largest < 1e-6) return z; // repeated roots settle slowly
  }
  return null;
}

const gcdSmall = (a: number, b: number): number => (b ? gcdSmall(b, a % b) : Math.abs(a));

/** Every polynomial of exactly this degree with coefficients up to `size`, leading one positive, no common factor, nonzero constant (except x itself). */
export function* polynomials(degree: number, size: number): Generator<number[]> {
  const c = Array<number>(degree + 1).fill(-size);
  c[degree] = 1;
  for (;;) {
    if ((c[0] !== 0 || (degree === 1 && c[1] === 1)) && c.reduce(gcdSmall, 0) === 1) yield c.slice();
    let k = 0;
    while (k <= degree && c[k] === size) {
      c[k] = k === degree ? 1 : -size;
      k++;
    }
    if (k > degree) return;
    c[k]++;
  }
}
export const polynomialCount = (degree: number, size: number): number => size * (2 * size + 1) ** degree;

export function buildSky(degree: number, size: number, limit = 400_000): Stars {
  const at: number[] = [];
  const of: number[] = [];
  const polys: number[] = [];
  let [solved, failed] = [0, 0];
  for (const c of polynomials(degree, size)) {
    if (of.length + degree > limit) break;
    const z = rootsOf(c);
    if (!z) {
      failed++;
      continue;
    }
    const id = solved++;
    polys.push(...c);
    for (let k = 0; k < degree; k++) {
      at.push(z[2 * k], Math.abs(z[2 * k + 1]) < 1e-9 ? 0 : z[2 * k + 1]);
      of.push(id);
    }
  }
  return { at: Float32Array.from(at), of: Uint32Array.from(of), polys: Int8Array.from(polys), degree, count: of.length, solved, failed };
}

/* ------------------------------------------------------------ whole-number polynomials */

/** "x² − 2", with real superscripts left to MathText: "x^2 − 2". */
export function polyText(c: readonly (bigint | number)[], x = 'x'): string {
  const parts: string[] = [];
  for (let k = c.length - 1; k >= 0; k--) {
    const v = BigInt(c[k]);
    if (!v) continue;
    const size = absBig(v);
    const power = k === 0 ? '' : k === 1 ? x : `${x}^${k}`;
    parts.push(`${v < B0 ? (parts.length ? ' − ' : '−') : parts.length ? ' + ' : ''}${size === B1 && k ? '' : size}${power}`);
  }
  return parts.join('') || '0';
}
export const trim = (c: readonly bigint[]): bigint[] => {
  let n = c.length;
  while (n > 1 && !c[n - 1]) n--;
  const g = c.reduce((a, v) => gcdBig(a, v), B0) || B1;
  const s = c[n - 1] < B0 ? -g : g;
  return c.slice(0, n).map((v) => v / s);
};
export const heightOf = (c: readonly bigint[]): bigint => c.reduce((a, v) => (absBig(v) > a ? absBig(v) : a), B0);

export function evalPoly(R: Reals, c: readonly bigint[], x: CBall): CBall {
  let v = R.complex(R.int(0));
  for (let k = c.length - 1; k >= 0; k--) v = R.cadd(R.cmul(v, x), R.complex(R.int(c[k])));
  return v;
}

/** The root of c that Newton's method reaches from x, or null. Coordinates are midpoints, good to nearly all digits held. */
export function rootNear(R: Reals, c: readonly bigint[], x: CBall, steps = 60): CBall | null {
  const d = c.slice(1).map((v, k) => v * BigInt(k + 1));
  const bare = (b: Ball): Ball => ({ m: b.m, r: B0 });
  let z: CBall = { re: bare(x.re), im: bare(x.im) };
  try {
    for (let k = 0; k < steps; k++) {
      const step = R.cdiv(evalPoly(R, c, z), evalPoly(R, d, z));
      z = { re: bare(R.sub(z.re, step.re)), im: bare(R.sub(z.im, step.im)) };
      if (absBig(step.re.m) + absBig(step.im.m) < B1 << B12) return z;
    }
  } catch (e) {
    if (!(e instanceof NeedMoreDigits)) throw e;
  }
  return null;
}

export interface LocalStar {
  poly: bigint[];
  /** Offset from the target, in units of the view's half-width. */
  x: number;
  y: number;
  /** Decimal digits in the largest coefficient. */
  digits: number;
  /** The polynomial is zero at the target as far as every digit held can tell. */
  lands: boolean;
}

/**
 * The stars around `target` in a window of half-width 10^-depth: roots of the simplest polynomials that come
 * that close. The lattice hands over a basis of small polynomials that are tiny at the target, and small
 * combinations of those fill the window. Not every algebraic number there, but the simplest ones.
 */
export function starsNear(target: (R: Reals) => CBall, degree: number, depth: number, reach = 3): LocalStar[] {
  const R = Reals.forDigits(3 * depth + 40);
  const x = target(R);
  const powers: CBall[] = [R.complex(R.int(1))];
  for (let k = 1; k <= degree; k++) powers.push(R.cmul(powers[k - 1], x));
  // A reduced row has |p(target)| near 10^-digits times its height, so its root sits about 10^-digits away.
  const { rows } = huntRelation(R, powers, Math.max(2, Math.ceil(depth)));
  const use = rows.slice(0, Math.min(rows.length, 4));
  const seen = new Set<string>();
  const out: LocalStar[] = [];
  const half = 10 ** -Math.min(300, depth);
  const scaleBits = BigInt(Math.floor(depth * 3.3219281));
  const near = (a: Ball, b: Ball) => {
    // (a − b) / 10^-depth without losing it to underflow
    const d = a.m - b.m;
    const s = R.P - scaleBits - B60;
    return (Number(s > B0 ? d >> s : d << -s) / 2 ** 60) * (2 ** -Number(scaleBits) / half);
  };
  const visit = (k: number, sum: bigint[]) => {
    if (k === use.length) {
      const c = trim(sum);
      if (c.length < 2) return;
      const key = c.join();
      if (seen.has(key)) return;
      seen.add(key);
      const z = rootNear(R, c, x);
      if (!z) return;
      const [dx, dy] = [near(z.re, x.re), near(z.im, x.im)];
      if (Math.abs(dx) < 1.6 && Math.abs(dy) < 1.6) out.push({ poly: c, x: dx, y: dy, digits: String(heightOf(c)).length, lands: R.cTouchesZero(evalPoly(R, c, x)) });
      return;
    }
    const span = k === 0 ? reach : k === 1 ? reach : 1;
    for (let j = k === 0 ? 0 : -span; j <= span; j++) visit(k + 1, sum.map((v, i) => v + BigInt(j) * use[k][i]));
  };
  visit(0, powers.map(() => B0));
  return out.sort((a, b) => (heightOf(a.poly) < heightOf(b.poly) ? -1 : 1)).slice(0, 220);
}
