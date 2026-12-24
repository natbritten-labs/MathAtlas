/**
 * Exact numbers of the form (a + b√3 + c√5 + d√15 + …) / n, with whole numbers on top and any product of
 * the square roots of 3, 5, 7 and 11. Every unit-distance graph built by hand in this module has its
 * coordinates here, so "exactly one apart" is decided by whole-number arithmetic and never by a tolerance.
 *
 * A term is indexed by a bit mask over ROOTS: bit 0 is √3, bit 1 is √5, bit 2 is √7, bit 3 is √11.
 */
const ROOTS = [3, 5, 7, 11] as const;
const TERMS = 1 << ROOTS.length;

const radicand = (mask: number): number => ROOTS.reduce((p, r, i) => (mask & (1 << i) ? p * r : p), 1);
const RADICAND = Array.from({ length: TERMS }, (_, m) => radicand(m));
const FLOAT = RADICAND.map(Math.sqrt);

const NIL = BigInt(0);
const UNIT = BigInt(1);

const gcd = (a: bigint, b: bigint): bigint => {
  let x = a < NIL ? -a : a;
  let y = b < NIL ? -b : b;
  while (y) [x, y] = [y, x % y];
  return x;
};

export class Surd {
  private constructor(
    /** Mask and coefficient of each term that is not zero, in order of mask. */
    readonly terms: readonly (readonly [mask: number, coefficient: bigint])[],
    readonly den: bigint,
  ) {}

  private static make(coefficients: Map<number, bigint>, den: bigint): Surd {
    let g = den;
    for (const c of coefficients.values()) g = gcd(g, c);
    if (g === NIL) g = UNIT;
    const terms = [...coefficients]
      .filter(([, c]) => c !== NIL)
      .sort((a, b) => a[0] - b[0])
      .map(([m, c]) => [m, c / g] as const);
    return new Surd(terms, den / g);
  }

  static of(whole: number, den = 1): Surd {
    return Surd.make(new Map([[0, BigInt(whole)]]), BigInt(den));
  }

  /** (coefficient · √n) / den, for n a product of distinct members of 3, 5, 7 and 11. */
  static root(n: number, coefficient = 1, den = 1): Surd {
    const mask = RADICAND.indexOf(n);
    if (mask < 0) throw new Error(`√${n} is outside the field`);
    return Surd.make(new Map([[mask, BigInt(coefficient)]]), BigInt(den));
  }

  plus(o: Surd): Surd {
    const sum = new Map<number, bigint>();
    for (const [m, c] of this.terms) sum.set(m, c * o.den);
    for (const [m, c] of o.terms) sum.set(m, (sum.get(m) ?? NIL) + c * this.den);
    return Surd.make(sum, this.den * o.den);
  }

  negate(): Surd {
    return new Surd(this.terms.map(([m, c]) => [m, -c] as const), this.den);
  }

  minus(o: Surd): Surd {
    return this.plus(o.negate());
  }

  times(o: Surd): Surd {
    const product = new Map<number, bigint>();
    for (const [m, a] of this.terms)
      for (const [n, b] of o.terms) {
        // √p · √q is √(pq) with every shared root pulled out as a whole number.
        const key = m ^ n;
        product.set(key, (product.get(key) ?? NIL) + a * b * BigInt(RADICAND[m & n]));
      }
    return Surd.make(product, this.den * o.den);
  }

  /** The square roots of distinct products are independent over the rationals, so equality is term by term. */
  equals(o: Surd): boolean {
    return this.key === o.key;
  }

  get key(): string {
    return `${this.terms.map(([m, c]) => `${m}:${c}`).join(',')}/${this.den}`;
  }

  get value(): number {
    let v = 0;
    for (const [m, c] of this.terms) v += Number(c) * FLOAT[m];
    return v / Number(this.den);
  }

  /** "(3 + √33)/6" */
  toString(): string {
    if (!this.terms.length) return '0';
    const parts = this.terms.map(([m, c], i) => {
      const size = c < NIL ? -c : c;
      const body = m === 0 ? `${size}` : `${size === UNIT ? '' : size}√${RADICAND[m]}`;
      return i === 0 ? `${c < NIL ? '−' : ''}${body}` : ` ${c < NIL ? '−' : '+'} ${body}`;
    });
    const top = parts.join('');
    return this.den === UNIT ? top : `${parts.length > 1 ? `(${top})` : top}/${this.den}`;
  }
}

export const ZERO = Surd.of(0);
export const ONE = Surd.of(1);
