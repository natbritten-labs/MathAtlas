/** How large the denominator of a number would have to be, if the number were a fraction. */
import { Reals } from './ball';
import { rat, type Rat } from './rational';
import { type Num, value } from './tower';

const B0 = BigInt(0);
const B1 = BigInt(1);
const B10 = BigInt(10);

/** The fraction with the smallest denominator in the closed interval, by the continued fraction algorithm. */
export function simplestBetween(lo: Rat, hi: Rat): Rat {
  if (lo.n <= B0 && hi.n >= B0) return rat(B0);
  if (hi.n < B0) {
    const s = simplestBetween({ n: -hi.n, d: hi.d }, { n: -lo.n, d: lo.d });
    return { n: -s.n, d: s.d };
  }
  const floor = lo.n / lo.d;
  if (floor * lo.d === lo.n) return rat(floor);
  if (floor < hi.n / hi.d) return rat(floor + B1);
  const rest = simplestBetween({ n: hi.d, d: hi.n - floor * hi.d }, { n: lo.d, d: lo.n - floor * lo.d });
  return rat(floor * rest.n + rest.d, rest.n);
}

export interface Step {
  digits: number;
  /** The simplest fraction that agrees with the number to within 10^−digits. */
  best: Rat;
}
/** For more and more digits of a real number, the simplest fraction still possible. */
export function possibleFractions(x: Num, most: number, step: number): Step[] {
  const R = Reals.forDigits(most + 20);
  const v = value(R, x).re;
  const one = B1 << R.P;
  const out: Step[] = [];
  for (let digits = step; digits <= most; digits += step) {
    const slack = one / B10 ** BigInt(digits) + v.r;
    out.push({ digits, best: simplestBetween(rat(v.m - slack, one), rat(v.m + slack, one)) });
  }
  return out;
}
