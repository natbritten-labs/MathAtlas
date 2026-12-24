/**
 * Points with rational coordinates need two colors. If (a/c)² + (b/c)² = 1 in lowest terms then c is odd and just one
 * of a, b is odd. So a unit step between rational points never changes which fractions 1/2, 1/4, … the coordinates
 * carry, and always flips a parity. (Woodall, 1973.)
 */
export interface Fraction {
  num: number;
  den: number;
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
export function fraction(num: number, den = 1): Fraction {
  const g = gcd(num, den) || 1;
  const s = den < 0 ? -1 : 1;
  return { num: (s * num) / g, den: (s * den) / g };
}
export const plus = (a: Fraction, b: Fraction): Fraction => fraction(a.num * b.den + b.num * a.den, a.den * b.den);
export const show = (a: Fraction): string => (a.den === 1 ? `${a.num}`.replace('-', '−') : `${a.num}/${a.den}`.replace('-', '−'));

/** The multiple m/2^k in [0, 1) such that x − m/2^k has an odd denominator, as [m, 2^k]. */
export function dyadicPart(x: Fraction): [number, number] {
  let two = 1;
  let q = x.den;
  while (q % 2 === 0) {
    q /= 2;
    two *= 2;
  }
  for (let m = 0; ; m++) if ((x.num - m * q) % two === 0) return [m, two];
}

const parity = (x: Fraction): number => {
  const [m, two] = dyadicPart(x);
  const rest = fraction(x.num * two - m * x.den, x.den * two);
  return Math.abs(rest.num) % 2;
};

export const rationalColor = (x: Fraction, y: Fraction): number => (parity(x) + parity(y)) % 2;

/** Rational unit steps from the Pythagorean triples with the given largest hypotenuse. */
export function rationalSteps(limit: number): [Fraction, Fraction][] {
  const out: [Fraction, Fraction][] = [
    [fraction(1), fraction(0)],
    [fraction(0), fraction(1)],
  ];
  for (let c = 3; c <= limit; c++)
    for (let a = 1; a < c; a++) {
      const b = Math.sqrt(c * c - a * a);
      if (Number.isInteger(b) && gcd(a, c) === 1) out.push([fraction(a, c), fraction(b, c)], [fraction(-a, c), fraction(b, c)]);
    }
  return out;
}
