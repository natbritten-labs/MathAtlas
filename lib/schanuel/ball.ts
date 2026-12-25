const B0 = BigInt(0);
const B1 = BigInt(1);
const B2 = BigInt(2);
const B3 = BigInt(3);
const B4 = BigInt(4);
const B5 = BigInt(5);
const B10 = BigInt(10);
const B16 = BigInt(16);
const B60 = BigInt(60);
const B239 = BigInt(239);

/**
 * Ball arithmetic. A real number is held as a whole number m and a radius r, both in units of 2^-bits, and
 * every operation returns a ball that is certain to contain the exact answer. So when a ball does not touch
 * zero, the number is not zero: that is a proof, whatever the rounding did.
 *
 * Complex numbers are pairs of balls.
 */
export interface Ball {
  m: bigint;
  r: bigint;
}
export interface CBall {
  re: Ball;
  im: Ball;
}

/** The number is too close to a forbidden value at this precision; more digits may help. */
export class NeedMoreDigits extends Error {}
/** The number is beyond what the page is willing to compute. */
export class TooLarge extends Error {}

const abs = (a: bigint) => (a < B0 ? -a : a);
const sizeInBits = (a: bigint): number => {
  a = abs(a);
  if (!a) return 0;
  const hex = a.toString(16);
  return 4 * (hex.length - 1) + (32 - Math.clz32(parseInt(hex[0], 16)));
};
function isqrt(n: bigint): bigint {
  if (n < B2) return n;
  let x = B1 << BigInt((sizeInBits(n) + 1) >> 1);
  for (;;) {
    const y = (x + n / x) >> B1;
    if (y >= x) return x;
    x = y;
  }
}
/** Division rounded towards minus infinity by a power of two is what >> does; its error is below one unit. */
const LARGEST_EXPONENT = 4000;

const cache = new Map<string, bigint>();
const remember = (key: string, make: () => bigint): bigint => {
  let v = cache.get(key);
  if (v === undefined) {
    if (cache.size > 200) cache.clear();
    cache.set(key, (v = make()));
  }
  return v;
};
/** atan(1/q) or atanh(1/q), in units of 2^-w, off by less than `terms` units. */
function atanInverse(q: bigint, w: number, hyperbolic: boolean): bigint {
  let power = (B1 << BigInt(w)) / q;
  let sum = power;
  for (let k = B3, sign = -B1; power; k += B2, sign = -sign) {
    power /= q * q;
    sum += (hyperbolic ? B1 : sign) * (power / k);
  }
  return sum;
}
const GUARD = 40;
const piAt = (w: number) => remember(`pi${w}`, () => (B16 * atanInverse(B5, w + GUARD, false) - B4 * atanInverse(B239, w + GUARD, false)) >> BigInt(GUARD));
const ln2At = (w: number) => remember(`ln2${w}`, () => (B2 * atanInverse(B3, w + GUARD, true)) >> BigInt(GUARD));

export class Reals {
  readonly P: bigint;
  readonly one: bigint;
  constructor(readonly bits: number) {
    this.P = BigInt(bits);
    this.one = B1 << this.P;
  }

  static forDigits(digits: number): Reals {
    return new Reals(Math.ceil(digits * 3.3219281) + 24);
  }

  int = (n: bigint | number): Ball => ({ m: BigInt(n) << this.P, r: B0 });
  ratio(n: bigint, d: bigint): Ball {
    const top = n << this.P;
    return { m: top / d, r: top % d ? B1 : B0 };
  }
  /** Exactly the double. */
  double(x: number): Ball {
    if (!Number.isFinite(x)) throw new TooLarge('Not a finite number');
    let [m, e] = [x, 0];
    while (!Number.isInteger(m)) [m, e] = [m * 2, e + 1];
    const s = this.bits - e;
    const b = BigInt(m);
    return s >= 0 ? { m: b << BigInt(s), r: B0 } : { m: b >> BigInt(-s), r: B1 };
  }
  pi = (): Ball => ({ m: piAt(this.bits), r: B2 });

  neg = (a: Ball): Ball => ({ m: -a.m, r: a.r });
  add = (a: Ball, b: Ball): Ball => ({ m: a.m + b.m, r: a.r + b.r });
  sub = (a: Ball, b: Ball): Ball => ({ m: a.m - b.m, r: a.r + b.r });
  mul(a: Ball, b: Ball): Ball {
    const r = abs(a.m) * b.r + abs(b.m) * a.r + a.r * b.r;
    return { m: (a.m * b.m) >> this.P, r: (r >> this.P) + (r ? B2 : B1) };
  }
  scale = (a: Ball, k: bigint): Ball => ({ m: a.m * k, r: a.r * abs(k) });
  div(a: Ball, b: Ball): Ball {
    const low = abs(b.m) - b.r;
    if (low <= B0) throw new NeedMoreDigits('Dividing by something that may be zero');
    const m = (a.m << this.P) / b.m;
    const r = ((a.r * abs(b.m) + abs(a.m) * b.r) << this.P) / (abs(b.m) * low);
    return { m, r: r + B2 };
  }
  sqrt(a: Ball): Ball {
    if (a.m + a.r < B0) throw new Error('Square root of a negative number');
    if (a.m - a.r <= B0) {
      if (a.m === B0 && a.r === B0) return { m: B0, r: B0 };
      const top = isqrt((a.m + a.r) << this.P) + B1;
      return { m: top >> B1, r: (top >> B1) + B1 };
    }
    const m = isqrt(a.m << this.P);
    return { m, r: a.r ? (a.r << this.P) / isqrt((a.m - a.r) << this.P) + B2 : B1 };
  }

  sign(a: Ball): -1 | 0 | 1 {
    return a.m > a.r ? 1 : a.m < -a.r ? -1 : 0;
  }
  touchesZero = (a: Ball): boolean => abs(a.m) <= a.r;
  toNumber(a: Ball): number {
    const s = sizeInBits(a.m) - 60;
    return s > 0 ? Number(a.m >> BigInt(s)) * 2 ** (s - this.bits) : Number(a.m) * 2 ** -Math.min(this.bits, 1000) * 2 ** -Math.max(0, this.bits - 1000);
  }
  /** An upper bound for |a| as a power of ten, for "below 10^k" messages. */
  log10Above(a: Ball): number {
    const top = abs(a.m) + a.r;
    return top ? (sizeInBits(top) - this.bits) * 0.30102999566 : -Infinity;
  }

  exp(a: Ball): Ball {
    if (a.m > BigInt(LARGEST_EXPONENT) << this.P) throw new TooLarge('That exponential is too large for this page');
    if (a.r > this.one) throw new NeedMoreDigits('Not enough digits');
    if (a.m < -(BigInt(this.bits + 8) << this.P)) return { m: B0, r: B2 };
    // e^m = 2^k e^t with t between 0 and ln 2, worked out with enough extra bits to survive the shift by k.
    const up = Math.max(0, Math.ceil((Number(a.m >> this.P) + 1) * 1.4427));
    const w = this.bits + GUARD + up;
    const x = a.m << BigInt(w - this.bits);
    const ln2 = ln2At(w);
    let k = x / ln2;
    if (x < B0) k -= B1;
    const halvings = 8;
    const t = (x - k * ln2) >> BigInt(halvings);
    let term = B1 << BigInt(w);
    let sum = term;
    for (let j = B1; term; j++) {
      term = ((term * t) >> BigInt(w)) / j;
      sum += term;
    }
    for (let j = 0; j < halvings; j++) sum = (sum * sum) >> BigInt(w);
    const shift = BigInt(w - this.bits) - k;
    const m = shift >= B0 ? sum >> shift : sum << -shift;
    // e^(m±r) differs from e^m by less than 2r e^m when r ≤ 1.
    return { m, r: ((B2 * a.r * (m + B1)) >> this.P) + (a.r ? B3 : B2) };
  }
  log(a: Ball): Ball {
    if (a.m + a.r <= B0) throw new Error('Logarithm of a number that is not positive');
    if (a.m <= a.r) throw new NeedMoreDigits('Logarithm of something that may be zero');
    const w = this.bits + GUARD;
    const W = BigInt(w);
    const size = sizeInBits(a.m);
    // a.m = 2^size · f with f in [1/2, 1), then square roots bring f close to 1.
    let f = size > w ? a.m >> BigInt(size - w) : a.m << BigInt(w - size);
    const roots = 10;
    for (let j = 0; j < roots; j++) f = isqrt(f << W);
    const one = B1 << W;
    const z = ((f - one) << W) / (f + one);
    const z2 = (z * z) >> W;
    let power = z;
    let sum = z;
    for (let j = B3; power; j += B2) {
      power = (power * z2) >> W;
      sum += power / j;
      if (power === -B1) break;
    }
    const v = (sum << BigInt(roots + 1)) + BigInt(size - this.bits) * ln2At(w);
    return { m: v >> BigInt(GUARD), r: a.r ? (a.r << this.P) / (a.m - a.r) + B3 : B2 };
  }
  /** cos and sin together. */
  cosSin(a: Ball): [Ball, Ball] {
    if (abs(a.m) > B1 << (this.P + B60)) throw new TooLarge('That angle is too large for this page');
    const extra = Math.max(0, sizeInBits(a.m) - this.bits);
    const w = this.bits + GUARD + extra;
    const W = BigInt(w);
    const two = B2 * piAt(w);
    let t = a.m << BigInt(w - this.bits);
    t -= (t / two) * two;
    const halvings = 8;
    t >>= BigInt(halvings);
    let c = B1 << W;
    let s = t;
    let term = t;
    for (let j = B2; term && term !== -B1; j++) {
      term = ((term * t) >> W) / j;
      const sign = (j / B2) % B2 ? -B1 : B1;
      if (j % B2) s += sign * term;
      else c += sign * term;
    }
    for (let j = 0; j < halvings; j++) [c, s] = [(c * c - s * s) >> W, (B2 * c * s) >> W];
    const down = BigInt(w - this.bits);
    const r = a.r + B2;
    return [{ m: c >> down, r }, { m: s >> down, r }];
  }
  /** The angle of (x, y) between −π and π. */
  angle(x: Ball, y: Ball): Ball {
    if (y.m === B0 && y.r === B0) {
      const s = this.sign(x);
      if (!s) throw new NeedMoreDigits('The angle of something that may be zero');
      return s > 0 ? { m: B0, r: B0 } : this.pi();
    }
    const [sx, sy] = [this.sign(x), this.sign(y)];
    const half = { m: this.pi().m >> B1, r: B2 };
    // Turn so that the ratio is at most about 1.
    if (abs(y.m) > abs(x.m)) {
      if (!sy) throw new NeedMoreDigits('The angle of something that may be zero');
      const t = this.atan(this.div(x, y));
      return this.sub(sy > 0 ? half : this.neg(half), t);
    }
    if (!sx) throw new NeedMoreDigits('The angle of something that may be zero');
    const t = this.atan(this.div(y, x));
    if (sx > 0) return t;
    if (!sy) throw new NeedMoreDigits('The angle jumps here');
    return sy > 0 ? this.add(t, this.pi()) : this.sub(t, this.pi());
  }
  private atan(a: Ball): Ball {
    let t = a;
    const one = this.int(1);
    const halvings = 6;
    for (let j = 0; j < halvings; j++) t = this.div(t, this.add(one, this.sqrt(this.add(one, this.mul(t, t)))));
    const t2 = this.mul(t, t);
    let power = t;
    let sum = t;
    const terms = BigInt(Math.ceil(this.bits / 10) + 3);
    for (let k = B1; k <= terms; k++) {
      power = this.neg(this.mul(power, t2));
      const d = B2 * k + B1;
      sum = this.add(sum, { m: power.m / d, r: power.r / d + B1 });
    }
    return this.scale({ m: sum.m, r: sum.r + B1 }, B1 << BigInt(halvings));
  }

  /* ------------------------------------------------------------ complex */

  complex = (re: Ball, im: Ball = { m: B0, r: B0 }): CBall => ({ re, im });
  cadd = (a: CBall, b: CBall): CBall => ({ re: this.add(a.re, b.re), im: this.add(a.im, b.im) });
  csub = (a: CBall, b: CBall): CBall => ({ re: this.sub(a.re, b.re), im: this.sub(a.im, b.im) });
  cmul(a: CBall, b: CBall): CBall {
    if (exactZero(a.im) && exactZero(b.im)) return { re: this.mul(a.re, b.re), im: { m: B0, r: B0 } };
    return { re: this.sub(this.mul(a.re, b.re), this.mul(a.im, b.im)), im: this.add(this.mul(a.re, b.im), this.mul(a.im, b.re)) };
  }
  cdiv(a: CBall, b: CBall): CBall {
    if (exactZero(b.im)) return { re: this.div(a.re, b.re), im: exactZero(a.im) ? a.im : this.div(a.im, b.re) };
    const size = this.add(this.mul(b.re, b.re), this.mul(b.im, b.im));
    const top = this.cmul(a, { re: b.re, im: this.neg(b.im) });
    return { re: this.div(top.re, size), im: this.div(top.im, size) };
  }
  cexp(a: CBall): CBall {
    const size = this.exp(a.re);
    if (exactZero(a.im)) return { re: size, im: a.im };
    const [c, s] = this.cosSin(a.im);
    return { re: this.mul(size, c), im: this.mul(size, s) };
  }
  clog(a: CBall): CBall {
    if (exactZero(a.im) && this.sign(a.re) > 0) return { re: this.log(a.re), im: a.im };
    const size = this.log(this.add(this.mul(a.re, a.re), this.mul(a.im, a.im)));
    return { re: { m: size.m >> B1, r: (size.r >> B1) + B1 }, im: this.angle(a.re, a.im) };
  }
  cTouchesZero = (a: CBall): boolean => this.touchesZero(a.re) && this.touchesZero(a.im);

  /** Decimal digits, cut off rather than rounded, and only as many as are certain up to one unit in the last place. */
  text(a: Ball, digits: number): string {
    const known = a.r ? Math.max(0, Math.floor((this.bits - sizeInBits(a.r)) * 0.30103) - 1) : digits;
    const n = Math.max(0, Math.min(digits, known));
    const ten = B10 ** BigInt(n);
    let v = ((abs(a.m) + a.r) * ten) >> this.P;
    const whole = v / ten;
    v %= ten;
    return `${a.m < B0 && (whole || v) ? '−' : ''}${whole}${n ? `.${v.toString().padStart(n, '0')}` : ''}`;
  }
}

const exactZero = (a: Ball): boolean => a.m === B0 && a.r === B0;

export { sizeInBits };
