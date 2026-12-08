/**
 * The largest known twin primes.
 *
 * Source: The Prime Pages (PrimePages, t5k.org), “The Top Twenty: Twin Primes”, retrieved
 * 8 December 2026 (https://t5k.org/top20/page.php?id=1). Each row is a pair N − 1, N + 1, with
 * N = k·bⁿ or N = m^(2e) − m^e. The Prime Pages credit discoverers by prover code, which is not
 * reproduced here.
 * Digit counts are recomputed from the expressions in the tests.
 */
export interface TwinRecord {
  rank: number;
  /** The pair is base·b^n − 1 and base·b^n + 1 (kind 'kbn'), or m^(2e) − m^e ∓ 1 (kind 'quad'). */
  kind: 'kbn' | 'quad';
  k: bigint;
  b: number;
  n: number;
  digits: number;
  /** Month and year found, as on the Prime Pages. */
  when: string;
}

const B = (s: string) => BigInt(s);

/** Each row: [k, b, n, digits, when] for k·bⁿ ± 1, or [m, 0, e, digits, when] for m^(2e) − m^e ± 1. */
const RAW: readonly [string, number, number, number, string][] = [
  ['2996863034895', 2, 1290000, 388342, 'Sep 2016'],
  ['3756801695685', 2, 666669, 200700, 'Dec 2011'],
  ['152748736824915', 2, 480480, 144654, 'Jan 2026'],
  ['669821552', 0, 8192, 144605, 'Apr 2024'],
  ['222710306', 0, 8192, 136770, 'Mar 2024'],
  ['9955858992', 11, 111111, 115721, 'Apr 2025'],
  ['15898321815', 2, 333645, 100448, 'Jun 2025'],
  ['65516468355', 2, 333333, 100355, 'Aug 2009'],
  ['1867513233', 2, 266698, 80294, 'May 2025'],
  ['201926367', 2, 266668, 80284, 'May 2024'],
  ['160204065', 2, 262148, 78923, 'Jul 2021'],
  ['1893611985', 0, 4096, 76000, 'Mar 2024'],
  ['1589173270', 0, 4096, 75376, 'Feb 2024'],
  ['996094234', 0, 4096, 73715, 'Jan 2024'],
  ['895721531', 0, 4096, 73337, 'Jan 2024'],
  ['795507696', 0, 4096, 72915, 'Jan 2024'],
  ['691595760', 0, 4096, 72417, 'Jan 2024'],
  ['647020826', 0, 4096, 72180, 'Jan 2024'],
  ['629813654', 0, 4096, 72084, 'Jan 2024'],
  ['504983334', 0, 4096, 71298, 'Jan 2024'],
];

export const TWIN_RECORDS: readonly TwinRecord[] = RAW.map(([k, b, n, digits, when], i) => ({
  rank: i + 1,
  kind: b === 0 ? 'quad' : 'kbn',
  k: B(k),
  b,
  n,
  digits,
  when,
}));

/** log₁₀ of the centre N of a record pair, for its digit count. */
export function recordLog10(r: TwinRecord): number {
  const lk = Math.log10(Number(r.k));
  if (r.kind === 'kbn') return lk + r.n * Math.log10(r.b);
  // m^(2e) − m^e ≈ m^(2e)
  return 2 * r.n * lk;
}

/** The record as text, e.g. “2996863034895 · 2^1290000 ± 1”. */
export function recordExpression(r: TwinRecord): string {
  if (r.kind === 'kbn') return `${r.k} · ${r.b}^${r.n} ± 1`;
  return `${r.k}^${2 * r.n} − ${r.k}^${r.n} ± 1`;
}
