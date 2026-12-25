/**
 * The number landscape: whole numbers laid out on the plane, with the primes lit. Three layouts share
 * one painter. It works backwards from each pixel to the number that lies there, so a picture costs
 * the same however far in or out the reader zooms.
 */

export type Layout = 'ulam' | 'sacks' | 'gauss';
export interface Quadratic { a: number; b: number; c: number }
export interface LandscapeView { cx: number; cy: number; /** pixels per unit */ zoom: number }

/** Numbers above this are left dark: the sieve stops here. */
export const LANDSCAPE_LIMIT = 40_000_000;

/** One bit for every odd number up to `limit`, set where it is prime. */
export function oddSieve(limit: number): Uint8Array {
  const half = Math.floor((limit - 1) / 2) + 1;
  const bits = new Uint8Array((half >> 3) + 1).fill(255);
  bits[0] &= ~1;
  for (let i = 1; (2 * i + 1) ** 2 <= limit; i++) {
    if (!(bits[i >> 3] & (1 << (i & 7)))) continue;
    const p = 2 * i + 1;
    for (let j = (p * p - 1) / 2; j < half; j += p) bits[j >> 3] &= ~(1 << (j & 7));
  }
  return bits;
}

export function inSieve(bits: Uint8Array, n: number): boolean {
  if (n < 3) return n === 2;
  if (!(n & 1)) return false;
  const i = (n - 1) >> 1;
  return (bits[i >> 3] & (1 << (i & 7))) !== 0;
}

/** The number at a cell of the Ulam spiral: 1 in the middle, 2 to its right, then anticlockwise. y points up. */
export function ulamNumber(x: number, y: number): number {
  const k = Math.max(Math.abs(x), Math.abs(y));
  const end = (2 * k + 1) ** 2;
  if (y === -k) return end - (k - x);
  if (x === -k) return end - 2 * k - (y + k);
  if (y === k) return end - 4 * k - (x + k);
  return end - 6 * k - (k - y);
}

/** The number whose dot covers a point of the Sacks spiral (n at distance √n, after √n turns), or −1. */
export function sacksNumber(x: number, y: number): number {
  const r = Math.hypot(x, y);
  const turn = Math.atan2(y, x) / (2 * Math.PI);
  const arm = Math.round(r - turn);
  const t = arm + turn;
  if (t < 0) return r < 0.5 ? 0 : -1;
  const n = Math.round(t * t);
  const s = Math.sqrt(n);
  const [px, py] = [s * Math.cos(2 * Math.PI * s), s * Math.sin(2 * Math.PI * s)];
  return (px - x) ** 2 + (py - y) ** 2 < 0.2 ? n : -1;
}

/** What a unit cell stands for, −1 for nothing: a number, or a² + b² in the plane of Gaussian integers. */
export const cellNumber = (layout: Layout, x: number, y: number): number =>
  layout === 'sacks' ? sacksNumber(x, y) : layout === 'ulam' ? ulamNumber(Math.round(x), Math.round(y)) : Math.round(x) ** 2 + Math.round(y) ** 2;

export function isGaussianPrimeAt(bits: Uint8Array, a: number, b: number): boolean {
  if (a && b) return inSieve(bits, a * a + b * b);
  const n = Math.abs(a + b);
  return n % 4 === 3 && inSieve(bits, n);
}

/** Whether n is a value of the polynomial at some whole number k ≥ 0. */
export function onPolynomial({ a, b, c }: Quadratic, n: number): boolean {
  if (a === 0) return b === 0 ? n === c : (n - c) % b === 0 && (n - c) / b >= 0;
  const d = b * b - 4 * a * (c - n);
  if (d < 0) return false;
  const s = Math.round(Math.sqrt(d));
  if (s * s !== d) return false;
  return [(-b + s) / (2 * a), (-b - s) / (2 * a)].some((k) => k >= 0 && Number.isInteger(k));
}

/** Reads "n^2 + n + 41", "4n² − 2n + 41", "3n+1". */
export function parseQuadratic(text: string): Quadratic | { error: string } {
  const s = text.toLowerCase().replace(/\s|\*/g, '').replace(/[−–]/g, '-').replace(/²/g, '^2').replace(/x|k/g, 'n');
  if (!s) return { error: 'type a polynomial such as n^2 + n + 41' };
  const out: Quadratic = { a: 0, b: 0, c: 0 };
  const term = /([+-]?)(\d*)(n(?:\^(\d+))?)?/y;
  let at = 0;
  while (at < s.length) {
    term.lastIndex = at;
    const m = term.exec(s);
    if (!m || !m[0] || (at > 0 && !m[1]) || (!m[2] && !m[3])) return { error: 'I read forms such as n^2 + n + 41' };
    const v = (m[1] === '-' ? -1 : 1) * (m[2] ? Number(m[2]) : 1);
    const power = m[3] ? Number(m[4] ?? 1) : 0;
    if (power > 2) return { error: 'keep to squares: nothing above n^2' };
    if (Math.abs(v) > 100_000) return { error: 'keep the coefficients below 100,000' };
    out[(['c', 'b', 'a'] as const)[power]] += v;
    at = term.lastIndex;
  }
  if (out.a < 0 || (out.a === 0 && out.b <= 0)) return { error: 'it must keep growing as n grows' };
  if (Math.abs(out.a) > 1000) return { error: 'keep the first coefficient to 1,000 or less' };
  return out;
}

export interface PolynomialRun { tried: number; primes: number; /** Primes a random set of numbers of the same sizes would hold. */ expected: number; firstRun: number }

/** How many of the positive values up to `limit` are prime, against 1 ⁄ ln n for numbers of that size. */
export function polynomialRun(q: Quadratic, isPrime: (n: number) => boolean, limit: number): PolynomialRun {
  const out: PolynomialRun = { tried: 0, primes: 0, expected: 0, firstRun: 0 };
  let unbroken = true;
  for (let k = 0; ; k++) {
    const v = (q.a * k + q.b) * k + q.c;
    if (v > limit) break;
    if (v < 1) { unbroken = false; continue; }
    out.tried++;
    const hit = isPrime(v);
    if (hit) out.primes++;
    if (v > 2) out.expected += Math.min(1, 1 / Math.log(v));
    if (unbroken && hit) out.firstRun++;
    else unbroken = false;
  }
  return out;
}

/* Amber for primes, sky for primes on the polynomial, a faint sky for its composites. */
const PRIME = [251, 191, 36];
const LIT = [125, 235, 255];
const TRACE = [30, 92, 130];
const GROUND = [10, 10, 26];

/**
 * Paint a view into RGBA pixels. Cells smaller than a pixel are averaged over a few samples; larger
 * ones get a gap between them. Rows y0 to y1 only, so that callers can work in slices.
 */
export function paintLandscape(
  out: Uint8ClampedArray, w: number, h: number,
  { layout, view, bits, limit, poly }: { layout: Layout; view: LandscapeView; bits: Uint8Array; limit: number; poly: Quadratic | null },
  y0 = 0, y1 = h,
): void {
  const { cx, cy, zoom } = view;
  const samples = zoom >= 1 ? 1 : Math.min(3, Math.ceil(1 / zoom));
  const near = zoom >= 5;
  const boost = zoom >= 1 ? 1 : 1 + 1.4 * Math.min(1, 1 - zoom);
  for (let j = y0; j < y1; j++) {
    for (let i = 0; i < w; i++) {
      let [r, g, b] = [0, 0, 0];
      for (let sj = 0; sj < samples; sj++) {
        for (let si = 0; si < samples; si++) {
          const x = cx + (i + (si + 0.5) / samples - w / 2) / zoom;
          const y = cy - (j + (sj + 0.5) / samples - h / 2) / zoom;
          let colour = GROUND;
          if (layout !== 'sacks' && near && (Math.abs(x - Math.round(x)) > 0.44 || Math.abs(y - Math.round(y)) > 0.44)) {
            r += 10; g += 10; b += 26;
            continue;
          }
          const n = cellNumber(layout, x, y);
          if (n > 0 && n <= limit) {
            const prime = layout === 'gauss' ? isGaussianPrimeAt(bits, Math.round(x), Math.round(y)) : inSieve(bits, n);
            const lit = poly !== null && layout !== 'gauss' && onPolynomial(poly, n);
            if (prime) colour = lit ? LIT : PRIME;
            else if (lit) colour = TRACE;
            else if (near) colour = [22, 24, 46];
          }
          const dim = poly && colour === PRIME && layout !== 'gauss' ? 0.5 : 1;
          r += GROUND[0] + (colour[0] - GROUND[0]) * dim;
          g += GROUND[1] + (colour[1] - GROUND[1]) * dim;
          b += GROUND[2] + (colour[2] - GROUND[2]) * dim;
        }
      }
      const s = samples * samples;
      const at = 4 * (j * w + i);
      out[at] = GROUND[0] + (r / s - GROUND[0]) * boost;
      out[at + 1] = GROUND[1] + (g / s - GROUND[1]) * boost;
      out[at + 2] = GROUND[2] + (b / s - GROUND[2]) * boost;
      out[at + 3] = 255;
    }
  }
}

/** The largest number in view, so that the sieve need go no further. */
export function viewReach(layout: Layout, { cx, cy, zoom }: LandscapeView, w: number, h: number): number {
  const [x, y] = [Math.abs(cx) + w / 2 / zoom + 1, Math.abs(cy) + h / 2 / zoom + 1];
  return layout === 'ulam' ? (2 * Math.max(x, y) + 1) ** 2 : x * x + y * y;
}
