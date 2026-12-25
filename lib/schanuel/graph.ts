/** Polynomials p(x, y) with whole coefficients, and where the graph y = eˣ over the complex numbers meets p = 0. */
import { type Expr, parse } from '@/lib/calculus/expr';
import { abs, add, cx, exp, isFinite2, mul, scale, type Complex, TAU } from '@/lib/complex/arithmetic';
import { turnsAlong } from '@/lib/complex/find';

/** Coefficients by "i,j" for xⁱyʲ. */
export type Two = Map<string, number>;
const DEGREE = 6;
const put = (m: Two, key: string, v: number) => (m.get(key) ?? 0) + v ? m.set(key, (m.get(key) ?? 0) + v) : m.delete(key);
export function readTwo(source: string): Two {
  const times = (a: Two, b: Two): Two => {
    const out: Two = new Map();
    for (const [k, v] of a) for (const [l, w] of b) {
      const [[i, j], [p, q]] = [k.split(',').map(Number), l.split(',').map(Number)];
      if (i + p > DEGREE || j + q > DEGREE) throw new Error(`Keep the powers at ${DEGREE} or less`);
      put(out, `${i + p},${j + q}`, v * w);
    }
    return out;
  };
  const go = (e: Expr): Two => {
    switch (e.k) {
      case 'num':
        if (!Number.isInteger(e.v)) throw new Error('Use whole numbers');
        return new Map(e.v ? [['0,0', e.v]] : []);
      case 'var': return new Map([[e.n === 'x' ? '1,0' : '0,1', 1]]);
      case 'neg': return new Map([...go(e.a)].map(([k, v]) => [k, -v]));
      case 'add': case 'sub': {
        const out = go(e.a);
        for (const [k, v] of go(e.b)) put(out, k, e.k === 'add' ? v : -v);
        return out;
      }
      case 'mul': return times(go(e.a), go(e.b));
      case 'pow': {
        if (e.b.k !== 'num' || !Number.isInteger(e.b.v) || e.b.v < 0 || e.b.v > DEGREE) throw new Error(`Use whole powers up to ${DEGREE}`);
        let out: Two = new Map([['0,0', 1]]);
        const base = go(e.a);
        for (let k = 0; k < e.b.v; k++) out = times(out, base);
        return out;
      }
      default: throw new Error('Use a polynomial in x and y');
    }
  };
  // "y = x" is read as y − x.
  const sides = source.split('=');
  if (sides.length > 2) throw new Error('Use one equals sign at most');
  const out = go(parse(sides.length === 2 ? `(${sides[0]})-(${sides[1]})` : source, ['x', 'y']));
  if (!out.size) throw new Error('This is 0 everywhere');
  if ([...out.values()].some((v) => Math.abs(v) > 1e6)) throw new Error('Keep the coefficients below a million');
  return out;
}
/** p(z, e^z) as a formula in z. */
export const asFormula = (p: Two): string =>
  [...p].map(([k, v]) => {
    const [i, j] = k.split(',').map(Number);
    return `(${v})${i ? `*z^${i}` : ''}${j ? `*exp(${j}*z)` : ''}`;
  }).join('+');
const powersOfY = (p: Two): number[] => [...new Set([...p.keys()].map((k) => Number(k.split(',')[1])))].sort((a, b) => a - b);
/** The number of zeros grows like this many for each unit of radius; 0 when there are finitely many. */
export function growth(p: Two): number {
  const j = powersOfY(p);
  return (j[j.length - 1] - j[0]) / Math.PI;
}
/** With one power of y only, p = a(x)·yʲ, and e^x is never 0: the zeros are those of a. */
export const finitelyMany = (p: Two): number | null => (powersOfY(p).length > 1 ? null : Math.max(...[...p.keys()].map((k) => Number(k.split(',')[0]))));

const evaluate = (p: Two, x: Complex, y: Complex): Complex => {
  let out = cx(0);
  for (const [k, v] of p) {
    const [i, j] = k.split(',').map(Number);
    let t = cx(v);
    for (let n = 0; n < i; n++) t = mul(t, x);
    for (let n = 0; n < j; n++) t = mul(t, y);
    out = add(out, t);
  }
  return out;
};
/** Is z a zero whatever y is? Such a zero is an algebraic number and says nothing about e^z. */
export function forcedByX(p: Two, z: Complex): boolean {
  return [cx(0.7, 1.1), cx(-1.3, 0.4), cx(2.1, -0.9)].every((y) => abs(evaluate(p, z, y)) < 1e-6);
}

/** Zeros with |z| < r, counted by the turning of p(z, e^z) on the circle. Null if a zero sits on it. */
export function zerosWithin(p: Two, r: number): number | null {
  const [low, high] = [powersOfY(p)[0], powersOfY(p).slice(-1)[0]];
  // Dividing by a power of e^z changes nothing about the zeros and keeps the numbers in range.
  const f = (re: number, im: number): Complex => {
    const shift = re > 0 ? high : low;
    let out = cx(0);
    for (const [k, v] of p) {
      const [i, j] = k.split(',').map(Number);
      let t = scale(exp(cx((j - shift) * re, (j - low) * im)), v);
      for (let n = 0; n < i; n++) t = mul(t, cx(re / r, im / r));
      // Rows with different powers of x keep their proportions.
      out = add(out, scale(t, r ** (i - DEGREE)));
    }
    return out;
  };
  const steps = Math.max(48, Math.ceil(12 * r));
  const path = Array.from({ length: steps }, (_, k) => cx(r * Math.cos((TAU * (k + 0.5)) / steps), r * Math.sin((TAU * (k + 0.5)) / steps)));
  if (path.some((z) => !isFinite2(f(z.re, z.im)))) return null;
  const n = turnsAlong(f, path);
  return n === null || n < 0 ? null : Math.abs(n);
}
