/** Exact fractions on big integers, always in lowest terms with a positive denominator. */
export interface Fraction {
  n: bigint;
  d: bigint;
}

const abs = (a: bigint) => (a < BigInt(0) ? -a : a);
function gcd(a: bigint, b: bigint): bigint {
  a = abs(a);
  b = abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

export function frac(n: bigint | number, d: bigint | number = BigInt(1)): Fraction {
  let [p, q] = [BigInt(n), BigInt(d)];
  if (q === BigInt(0)) throw new Error('A fraction cannot have 0 underneath');
  if (q < BigInt(0)) [p, q] = [-p, -q];
  const g = gcd(p, q) || BigInt(1);
  return { n: p / g, d: q / g };
}

export const plus = (a: Fraction, b: Fraction) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
export const minus = (a: Fraction, b: Fraction) => frac(a.n * b.d - b.n * a.d, a.d * b.d);
export const times = (a: Fraction, b: Fraction) => frac(a.n * b.n, a.d * b.d);
export const compare = (a: Fraction, b: Fraction) => {
  const v = a.n * b.d - b.n * a.d;
  return v < BigInt(0) ? -1 : v > BigInt(0) ? 1 : 0;
};

/** The nearest double, right even when both numbers are far too long for one. */
export function toNumber({ n, d }: Fraction): number {
  if (n === BigInt(0)) return 0;
  const sign = n < BigInt(0) ? -1 : 1;
  const m = abs(n);
  const shift = m.toString(2).length - d.toString(2).length;
  // 64 bits of quotient, then put the binary point back.
  const s = 64 - shift;
  const q = s >= 0 ? (m << BigInt(s)) / d : m / (d << BigInt(-s));
  let v = Number(q);
  for (let k = s; k !== 0; ) {
    const step = Math.max(-900, Math.min(900, k));
    v *= 2 ** -step;
    k -= step;
  }
  return sign * v;
}

export const show = ({ n, d }: Fraction) => (d === BigInt(1) ? `${n}` : `${n}/${d}`).replace('-', '−');

/** Reads "7/27", "0.25" or "1". Returns an explanation when it cannot. */
export function readFraction(text: string, maxDigits = 60): { value: Fraction; error: null } | { value: null; error: string } {
  const s = text.replace(/\s+/g, '').replace('−', '-');
  if (!s) return { value: null, error: 'Type a fraction such as 7/27.' };
  if (s.length > maxDigits) return { value: null, error: `Keep it under ${maxDigits} characters.` };
  let m = /^(-?\d+)\/(\d+)$/.exec(s);
  if (m) {
    if (/^0+$/.test(m[2])) return { value: null, error: 'The bottom of a fraction cannot be 0.' };
    return { value: frac(BigInt(m[1]), BigInt(m[2])), error: null };
  }
  m = /^(-?)(\d*)(?:\.(\d*))?$/.exec(s);
  if (m && (m[2] || m[3])) return { value: frac(BigInt(`${m[1]}${m[2] || '0'}${m[3] ?? ''}`), BigInt(10) ** BigInt((m[3] ?? '').length)), error: null };
  return { value: null, error: 'That is not a fraction. Try 7/27 or 0.25.' };
}
