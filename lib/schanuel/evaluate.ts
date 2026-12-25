/** One walk over a parsed formula, for any kind of arithmetic: exact normal forms, balls, or anything else. */
import { parse, type Expr } from '@/lib/calculus/expr';
import { type CBall, type Reals } from './ball';
import { rat, type Rat } from './rational';

const B0 = BigInt(0);
const B1 = BigInt(1);
const B2 = BigInt(2);
const B10 = BigInt(10);

export interface Arithmetic<T> {
  rat: (r: Rat) => T;
  pi: T;
  e: T;
  i: T;
  add: (a: T, b: T) => T;
  sub: (a: T, b: T) => T;
  neg: (a: T) => T;
  mul: (a: T, b: T) => T;
  div: (a: T, b: T) => T;
  pow: (a: T, b: T) => T;
  exp: (a: T) => T;
  log: (a: T) => T;
  sqrt: (a: T) => T;
}

/** A typed decimal is meant exactly: 0.1 is one tenth. */
function decimal(v: number): Rat {
  if (!Number.isFinite(v)) throw new Error('That number is too large');
  const [body, e = '0'] = String(v).split('e');
  const [whole, part = ''] = body.split('.');
  const k = Number(e) - part.length;
  if (Math.abs(k) > 40) throw new Error('That number is too long');
  return k >= 0 ? rat(BigInt(whole + part) * B10 ** BigInt(k)) : rat(BigInt(whole + part), B10 ** BigInt(-k));
}

export function evaluateWith<T>(e: Expr, K: Arithmetic<T>): T {
  const go = (x: Expr): T => {
    switch (x.k) {
      case 'num': return K.rat(decimal(x.v));
      case 'const': return x.n === 'π' ? K.pi : x.n === 'i' ? K.i : K.e;
      case 'var': throw new Error(`There is no value for ${x.n}`);
      case 'neg': return K.neg(go(x.a));
      case 'add': return K.add(go(x.a), go(x.b));
      case 'sub': return K.sub(go(x.a), go(x.b));
      case 'mul': return K.mul(go(x.a), go(x.b));
      case 'div': return K.div(go(x.a), go(x.b));
      case 'pow': return x.a.k === 'const' && x.a.n === 'e' ? K.exp(go(x.b)) : K.pow(go(x.a), go(x.b));
      case 'fn':
        if (x.f === 'exp') return K.exp(go(x.a));
        if (x.f === 'ln') return K.log(go(x.a));
        if (x.f === 'sqrt') return K.sqrt(go(x.a));
        throw new Error(`Use only +, −, ×, ÷, powers, sqrt, exp and log, not ${x.f}`);
      default: throw new Error('Not understood');
    }
  };
  return go(e);
}

const LONGEST = 120;
/** The parser keeps numbers as doubles, so one with more than 15 digits is first split into exact pieces. */
const long = (digits: string): string => (digits.length <= 15 ? String(Number(digits)) : `(${long(digits.slice(0, -15))}*10^15+${Number(digits.slice(-15))})`);
export const exactDigits = (source: string): string =>
  source.replace(/(\d+)(?:\.(\d+))?/g, (all, whole: string, part = '') => ((whole + part).replace(/^0+/, '').length <= 15 ? all : part ? `(${long(whole + part)}/10^${part.length})` : long(whole)));
/** Read a formula for a number. √2 may be typed with the root sign. */
export function readNumber(source: string): Expr {
  if (source.length > LONGEST) throw new Error(`Keep it under ${LONGEST} characters`);
  return parse(exactDigits(source).replace(/√/g, 'sqrt'), [], { complex: true });
}

const wholeNumber = (x: Expr): number | null => (x.k === 'num' && Number.isInteger(x.v) ? x.v : x.k === 'neg' && x.a.k === 'num' && Number.isInteger(x.a.v) ? -x.a.v : null);

/** The value of a formula straight from its definition, with no rewriting: an independent check on normal forms. */
export function ballOf(R: Reals, e: Expr): CBall {
  const real = R.complex;
  const K: Arithmetic<CBall> = {
    rat: (r) => real(R.ratio(r.n, r.d)),
    pi: real(R.pi()),
    e: real(R.exp(R.int(1))),
    i: { re: R.int(0), im: R.int(1) },
    add: R.cadd,
    sub: R.csub,
    neg: (a) => ({ re: R.neg(a.re), im: R.neg(a.im) }),
    mul: (a, b) => R.cmul(a, b),
    div: (a, b) => R.cdiv(a, b),
    exp: (a) => R.cexp(a),
    log: (a) => R.clog(a),
    pow: (a, b) => R.cexp(R.cmul(b, R.clog(a))),
    sqrt: (a) => (a.im.m === B0 && a.im.r === B0 && a.re.m + a.re.r >= B0 ? real(R.sqrt({ m: a.re.m < B0 ? B0 : a.re.m, r: a.re.r })) : R.cexp(R.cmul(real(R.ratio(B1, B2)), R.clog(a)))),
  };
  // Whole-number powers by multiplication, so that 0 and negative bases work.
  const go = (x: Expr): CBall => {
    if (x.k === 'pow') {
      const n = wholeNumber(x.b);
      if (n !== null && Math.abs(n) <= 200) {
        const b = go(x.a);
        let out = real(R.int(1));
        for (let k = 0; k < Math.abs(n); k++) out = R.cmul(out, b);
        return n < 0 ? R.cdiv(real(R.int(1)), out) : out;
      }
      return x.a.k === 'const' && x.a.n === 'e' ? K.exp(go(x.b)) : K.pow(go(x.a), go(x.b));
    }
    if (x.k === 'add' || x.k === 'sub' || x.k === 'mul' || x.k === 'div') return K[x.k](go(x.a), go(x.b));
    if (x.k === 'neg') return K.neg(go(x.a));
    if (x.k === 'fn') {
      const a = go(x.a);
      if (x.f === 'exp') return K.exp(a);
      if (x.f === 'ln') return K.log(a);
      if (x.f === 'sqrt') return K.sqrt(a);
    }
    return evaluateWith(x, K);
  };
  return go(e);
}
