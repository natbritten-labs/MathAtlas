/** Clocks, complex numbers over a clock, and geometry with finitely many points. */
export const mod = (a: number, n: number): number => ((a % n) + n) % n;
export function inverseOn(a: number, n: number): number | null {
  for (let x = 1; x < n; x++) if (mod(a * x, n) === 1) return x;
  return null;
}
export const isPrime = (n: number): boolean => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
/** The prime powers whose product is n, smallest prime first. */
export function primePowers(n: number): { p: number; k: number }[] {
  const out: { p: number; k: number }[] = [];
  for (let p = 2; n > 1; p++) {
    if (p * p > n) p = n;
    let k = 0;
    while (n % p === 0) { n /= p; k++; }
    if (k) out.push({ p, k });
  }
  return out;
}
/** Two numbers on the clock, neither of them 0, with product 0. */
export function zeroProduct(n: number): [number, number] | null {
  for (let a = 2; a * a <= n; a++) if (n % a === 0) return [a, n / a];
  return null;
}
export type Cell = readonly [number, number];
/** a + bi over the clock with p hours, where i² = c. */
export const mulPlane = (p: number, c: number, [a, b]: Cell, [u, v]: Cell): Cell => [mod(a * u + c * b * v, p), mod(a * v + b * u, p)];
export const squaresOn = (p: number): number[] => [...new Set(Array.from({ length: p }, (_, x) => (x * x) % p))].sort((a, b) => a - b);
/** A field needs c to have no square root on the clock. */
export const isField = (p: number, c: number): boolean => isPrime(p) && !squaresOn(p).includes(mod(c, p));
/** The powers 1, g, g², … until they come back or fall to 0. */
export function orbit(p: number, c: number, g: Cell): { cells: Cell[]; returns: boolean } {
  const cells: Cell[] = [];
  const seen = new Set<number>();
  let at: Cell = [1 % p, 0];
  while (!seen.has(at[0] * p + at[1])) {
    seen.add(at[0] * p + at[1]);
    cells.push(at);
    at = mulPlane(p, c, at, g);
  }
  return { cells, returns: at[0] === 1 % p && at[1] === 0 };
}
export function generators(p: number, c: number): Cell[] {
  const out: Cell[] = [];
  for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) if ((a || b) && orbit(p, c, [a, b]).cells.length === p * p - 1) out.push([a, b]);
  return out;
}
/** A line αx + βy = γ through two points of the p × p plane. */
export function lineThrough(p: number, [a, b]: Cell, [c, d]: Cell): { alpha: number; beta: number; gamma: number } | null {
  if (a === c && b === d) return null;
  const [alpha, beta] = [mod(d - b, p), mod(a - c, p)];
  return { alpha, beta, gamma: mod(alpha * a + beta * b, p) };
}
export function pointsOf(p: number, on: (x: number, y: number) => boolean): Cell[] {
  const out: Cell[] = [];
  for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if (on(x, y)) out.push([x, y]);
  return out;
}

/* ------------------------------------------------------------------ digits that go on to the left */

/** The last `places` digits of a whole number, going on to the left for ever by repeating `cycle`. */
export function leftward(source: string, base: number, places: number): bigint | string {
  const m = /^(?:\((\d{1,8})\))?(\d{0,20})$/.exec(source.trim());
  if (!m || !(m[1] ?? '') && !m[2]) return 'Write it like 312, or (9)5 for …9995';
  if ([...source].some((c) => /\d/.test(c) && Number(c) >= base)) return `In base ${base} the digits go up to ${base - 1}`;
  let s = m[2];
  while (m[1] && s.length < places) s = m[1] + s;
  s = s.slice(-places) || '0';
  return [...s].reduce((v, c) => v * BigInt(base) + BigInt(Number(c)), BigInt(0));
}
export const bigPow = (b: number, k: number): bigint => { let r = BigInt(1); for (let i = 0; i < k; i++) r *= BigInt(b); return r; };
export const digitsOf = (v: bigint, base: number, places: number): string => v.toString(base).padStart(places, '0').slice(-places);
export function columnSum(x: bigint, y: bigint, base: number, places: number): { digits: string; carries: number[] } {
  const [a, b] = [digitsOf(x, base, places), digitsOf(y, base, places)];
  const carries: number[] = new Array(places).fill(0);
  let [c, out] = [0, ''];
  for (let k = 0; k < places; k++) {
    const t = Number(a[places - 1 - k]) + Number(b[places - 1 - k]) + c;
    out = String(t % base) + out;
    c = t >= base ? 1 : 0;
    if (k + 1 < places) carries[places - 2 - k] = c;
  }
  return { digits: out, carries };
}
export function columnProduct(x: bigint, y: bigint, base: number, places: number): string {
  return digitsOf((x * y) % bigPow(base, places), base, places);
}
/** Ends in 5 in base ten, and its square ends in all the same digits: …8212890625. */
export function selfSquare(places: number): bigint {
  const m = bigPow(10, places);
  let v = BigInt(5);
  for (let k = 0; k < places; k++) v = (v * v) % m;
  return v;
}
/** The repeating leftward numeral for a fraction a/b, when b shares no factor with the base. */
export function leftFraction(a: number, b: number, base: number, places: number): bigint | null {
  const m = bigPow(base, places);
  const inv = invertBig(BigInt(b), m);
  if (inv === null) return null;
  return (((BigInt(a) * inv) % m) + m) % m;
}
function invertBig(a: bigint, m: bigint): bigint | null {
  let [r0, r1, s0, s1] = [m, a % m, BigInt(0), BigInt(1)];
  while (r1 !== BigInt(0)) { const t = r0 / r1; [r0, r1, s0, s1] = [r1, r0 - t * r1, s1, s0 - t * s1]; }
  return r0 === BigInt(1) ? ((s0 % m) + m) % m : null;
}
/** Whether a whole number has a square root among the p-adic whole numbers. */
export function hasRoot(p: number, target: number): boolean {
  if (target === 0) return true;
  let [t, twos] = [target, 0];
  while (t % p === 0) { t /= p; twos++; }
  if (twos % 2) return false;
  return p === 2 ? mod(t, 8) === 1 : squaresOn(p).includes(mod(t, p));
}
/** Whether digits found so far can be carried on to `places` places. */
export function leadsOn(p: number, target: number, chosen: readonly number[], places: number): boolean {
  return chosen.length >= places || nextSquareDigits(p, target, chosen).some((d) => leadsOn(p, target, [...chosen, d], places));
}
/** Digits d that may stand before the ones already chosen, so that x² − target is divisible by one more p. */
export function nextSquareDigits(p: number, target: number, chosen: readonly number[]): number[] {
  // `chosen` lists the lowest place first.
  const k = chosen.length;
  const m = bigPow(p, k);
  const x = chosen.reduceRight((v, d) => v * BigInt(p) + BigInt(d), BigInt(0));
  return Array.from({ length: p }, (_, d) => d).filter((d) => { const t = x + BigInt(d) * m; return (t * t - BigInt(target)) % (m * BigInt(p)) === BigInt(0); });
}
