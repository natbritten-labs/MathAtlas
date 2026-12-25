/** Exact fractions of whole numbers of any size. Every value is kept in lowest terms with a positive denominator. */
export interface Q {
  readonly n: bigint;
  readonly d: bigint;
}

export const B0 = BigInt(0);
export const B1 = BigInt(1);

export const babs = (a: bigint) => (a < B0 ? -a : a);
export function bgcd(a: bigint, b: bigint): bigint {
  let [x, y] = [babs(a), babs(b)];
  while (y) [x, y] = [y, x % y];
  return x;
}

export function q(n: bigint | number, d: bigint | number = B1): Q {
  let [a, b] = [BigInt(n), BigInt(d)];
  if (b === B0) throw new Error('division by zero');
  if (b < B0) [a, b] = [-a, -b];
  if (b === B1) return { n: a, d: b };
  const g = bgcd(a, b);
  return g === B1 ? { n: a, d: b } : { n: a / g, d: b / g };
}
export const Q0 = q(0);
export const Q1 = q(1);
export const qadd = (a: Q, b: Q) => (a.d === B1 && b.d === B1 ? { n: a.n + b.n, d: B1 } : q(a.n * b.d + b.n * a.d, a.d * b.d));
export const qneg = (a: Q): Q => ({ n: -a.n, d: a.d });
export const qsub = (a: Q, b: Q) => qadd(a, qneg(b));
export const qmul = (a: Q, b: Q) => (a.d === B1 && b.d === B1 ? { n: a.n * b.n, d: B1 } : q(a.n * b.n, a.d * b.d));
export const qdiv = (a: Q, b: Q) => q(a.n * b.d, a.d * b.n);
export const qzero = (a: Q) => a.n === B0;

/** The nearest double, also when top and bottom are far too long to convert on their own. */
export function qnum(a: Q): number {
  const direct = Number(a.n) / Number(a.d);
  if (Number.isFinite(direct) && (direct !== 0 || a.n === B0) && a.d < BigInt(Number.MAX_SAFE_INTEGER)) return direct;
  if (a.n === B0) return 0;
  const [ln, ld] = [babs(a.n).toString(2).length, a.d.toString(2).length];
  const shift = 64 - (ln - ld);
  const v = shift >= 0 ? (babs(a.n) << BigInt(shift)) / a.d : babs(a.n) / (a.d << BigInt(-shift));
  return (a.n < B0 ? -1 : 1) * Number(v) * 2 ** -shift;
}

/** A double as the fraction its shortest decimal spells, so that 0.1 becomes 1/10. */
export function qfrom(x: number, digits = 12): Q {
  if (!Number.isFinite(x)) throw new Error('not a finite number');
  const [m, e] = x.toExponential(digits).split('e');
  const [whole, frac = ''] = m.split('.');
  const top = BigInt(whole + frac);
  const power = Number(e) - frac.length;
  return power >= 0 ? q(top * BigInt(10) ** BigInt(power)) : q(top, BigInt(10) ** BigInt(-power));
}

/** Rounded to a grid of 1/steps, for positions that come from a pointer. */
export const snap = (x: number, steps = 100): Q => q(Math.round(x * steps), steps);

export const qtext = (a: Q) => (a.d === B1 ? `${a.n}` : `${a.n}/${a.d}`).replace('-', '−');
