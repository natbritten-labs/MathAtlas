/**
 * Fermat's infinite descent for x⁴ + y⁴ = z². A solution in positive integers would make
 * (x², y², z) a primitive Pythagorean triple whose two legs are squares. The proof takes such a
 * triple, writes it with Euclid's formula from (m, n), finds a second triple (x, n, m) and from it
 * (r, s), and shows r, s and m must all be squares, which gives a new solution (u, v, w) with
 * w < z. Repeating forever would give an endless decreasing sequence of positive integers.
 *
 * No solution exists, so the lines are evaluated on a real triple from (m, n): each line is
 * either true of it or the first place it stops being a solution.
 */

export type LineStatus = 'holds' | 'fails' | 'unreached';

interface DescentLine {
  text: string;
  status: LineStatus;
  detail: string;
}

export interface DescentRun {
  triple: [number, number, number];
  lines: DescentLine[];
  /** The index of the first line that fails, or null if every line holds (impossible, by the theorem). */
  firstFailure: number | null;
}

function gcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return a;
}

/** The whole square root of n, or null if n is not a perfect square. */
export function exactSqrt(n: number): number | null {
  if (n < 0 || !Number.isSafeInteger(n)) return null;
  const r = Math.round(Math.sqrt(n));
  for (const c of [r - 1, r, r + 1]) if (c >= 0 && c * c === n) return c;
  return null;
}

/** Euclid's formula needs m > n ≥ 1, coprime, of opposite parity; returns why not, or null. */
export function generatorProblem(m: number, n: number): string | null {
  if (!Number.isInteger(m) || !Number.isInteger(n) || n < 1 || m <= n) return 'it needs m > n ≥ 1';
  if (gcd(m, n) !== 1) return `m and n have the common factor ${gcd(m, n)}`;
  if ((m - n) % 2 === 0) return 'm and n must be of opposite parity (one odd, one even)';
  return null;
}

export function runDescent(m: number, n: number): DescentRun {
  const a = m * m - n * n;
  const b = 2 * m * n;
  const c = m * m + n * n;
  const x = exactSqrt(a);
  const y = exactSqrt(b);
  const lines: DescentLine[] = [];
  // Each line is judged on its own: it holds, fails, or cannot be evaluated because a number it
  // needs (x, or r and s) is not a whole number.
  const push = (text: string, ok: boolean | null, detail: string) => {
    lines.push({ text, status: ok === null ? 'unreached' : ok ? 'holds' : 'fails', detail });
  };

  push(
    'A solution makes (x², y², z) a primitive Pythagorean triple, so by Euclid’s formula x² = m² − n², y² = 2mn and z = m² + n² for some m > n.',
    true,
    `Here m = ${m}, n = ${n}: the triple is (${a}, ${b}, ${c}).`,
  );
  push('The odd leg m² − n² is the square x².', x !== null, x !== null ? `${a} = ${x}².` : `${a} is not a square.`);
  push('The even leg 2mn is the square y².', y !== null, y !== null ? `${b} = ${y}².` : `${b} is not a square.`);
  push(
    'Then x² + n² = m² is a second primitive triple, with x odd, so n is even.',
    x === null ? null : true,
    x === null ? 'Needs x, the square root of the odd leg, to be a whole number.' : `${x}² + ${n}² = ${m}², and n = ${n} is even.`,
  );
  const r = x !== null ? exactSqrt((m + x) / 2) : null;
  const s = x !== null ? exactSqrt((m - x) / 2) : null;
  push(
    'Euclid’s formula for that triple: x = r² − s², n = 2rs, m = r² + s².',
    x === null ? null : r !== null && s !== null,
    x === null ? 'Needs x.' : r !== null && s !== null ? `r = ${r}, s = ${s}: ${r}² − ${s}² = ${x}, 2·${r}·${s} = ${n}, ${r}² + ${s}² = ${m}.` : 'The generators are not whole numbers.',
  );
  const u = r !== null ? exactSqrt(r) : null;
  const v = s !== null ? exactSqrt(s) : null;
  const w = exactSqrt(m);
  push(
    'y² = 2mn = 4rs(r² + s²) with r, s and r² + s² pairwise coprime, so each is a square: r = u², s = v², m = w².',
    r === null || s === null ? null : u !== null && v !== null && w !== null,
    r === null || s === null
      ? 'Needs r and s.'
      : `r = ${r} ${u !== null ? `= ${u}²` : 'is not a square'}, s = ${s} ${v !== null ? `= ${v}²` : 'is not a square'}, m = ${m} ${w !== null ? `= ${w}²` : 'is not a square'}.`,
  );
  push(
    'So u⁴ + v⁴ = w², a new solution, with w ≤ m < z: smaller than the one we started with.',
    u === null || v === null || w === null ? null : true,
    u !== null && v !== null && w !== null ? `${u}⁴ + ${v}⁴ = ${w}², and ${w} < ${c}.` : 'Needs u, v and w.',
  );
  const firstFailure = lines.findIndex((l) => l.status === 'fails');
  return { triple: [a, b, c], lines, firstFailure: firstFailure < 0 ? null : firstFailure };
}

export interface NearMiss {
  m: number;
  n: number;
  triple: [number, number, number];
  /** Which leg is a perfect square. */
  squareLeg: 'odd' | 'even';
}

/** Primitive triples from generators m ≤ maxM with at least one leg a perfect square. */
export function nearMisses(maxM: number): NearMiss[] {
  const out: NearMiss[] = [];
  for (let m = 2; m <= maxM; m++)
    for (let n = 1; n < m; n++) {
      if (generatorProblem(m, n)) continue;
      const a = m * m - n * n;
      const b = 2 * m * n;
      const oddSquare = exactSqrt(a) !== null;
      const evenSquare = exactSqrt(b) !== null;
      if (oddSquare || evenSquare) out.push({ m, n, triple: [a, b, m * m + n * n], squareLeg: oddSquare ? 'odd' : 'even' });
    }
  return out.sort((p, q) => p.triple[2] - q.triple[2]);
}

/** Primitive triples from generators m ≤ maxM with both legs squares: by Fermat's theorem, none. */
export function bothLegsSquare(maxM: number): NearMiss[] {
  const out: NearMiss[] = [];
  for (let m = 2; m <= maxM; m++)
    for (let n = 1; n < m; n++) {
      if (generatorProblem(m, n)) continue;
      const a = m * m - n * n;
      const b = 2 * m * n;
      if (exactSqrt(a) !== null && exactSqrt(b) !== null) out.push({ m, n, triple: [a, b, m * m + n * n], squareLeg: 'odd' });
    }
  return out;
}
