/**
 * Whole tails at once. A formula in n is rewritten in t = 1/n, so that every n ≥ N lies in
 * 0 < t ≤ 1/N and one interval can hold them all. Two things keep a claim about the tail honest:
 * the formula must be shown to have a value at every term, on the formula as it was typed, and the
 * rewriting is only trusted where that has been done.
 */
import { add, dependsOn, div, equal, mul, neg, num, pow, simplify, sub, type Expr } from '@/lib/calculus/expr';
import { compileInterval, nameDecimals, type IntervalFn, type Iv } from './interval';

const T: Expr = { k: 'var', n: 't' };

/** Positive for every t > 0, by its shape alone. */
function plainlyPositive(e: Expr): boolean {
  switch (e.k) {
    case 'num':
      return e.v > 0;
    case 'const':
      return true;
    case 'var':
      return e.n === 't' || Number(e.n.slice(1)) > 0;
    case 'add':
    case 'mul':
    case 'div':
      return plainlyPositive(e.a) && plainlyPositive(e.b);
    case 'pow':
      return plainlyPositive(e.a);
    case 'fn':
      return e.f === 'exp' || e.f === 'cosh' || (e.f === 'sqrt' && plainlyPositive(e.a));
    default:
      return false;
  }
}

/** Rewrite a formula in n as one in t = 1/n over a single fraction bar. Equal wherever the formula has a value and every base of a varying power is positive. */
function atInfinity(e: Expr): Expr {
  const parts = (x: Expr): [Expr, Expr] => (x.k === 'div' ? [x.a, x.b] : [x, num(1)]);
  const go = (x: Expr): Expr => {
    switch (x.k) {
      case 'num':
      case 'const':
        return x;
      case 'var':
        return x.n === 'n' ? { k: 'div', a: num(1), b: T } : x;
      case 'neg':
        return neg(go(x.a));
      case 'fn':
        return { k: 'fn', f: x.f, a: go(x.a) };
      case 'pow': {
        const [a, b] = [go(x.a), go(x.b)];
        const constant = !dependsOn(b, 't');
        // for a fractional c, (a/b)ᶜ may have a value where aᶜ and bᶜ have none
        if (constant && a.k === 'div' && ((b.k === 'num' && Number.isInteger(b.v)) || plainlyPositive(a.b))) return div(pow(a.a, b), pow(a.b, b));
        if (constant || !dependsOn(a, 't')) return { k: 'pow', a, b };
        const [p, q] = parts(b);
        return { k: 'fn', f: 'exp', a: div(mul(p, { k: 'fn', f: 'ln', a }), q) };
      }
      default: {
        const [p, q] = parts(go(x.a));
        const [r, s] = parts(go(x.b));
        if (x.k === 'mul') return div(mul(p, r), mul(q, s));
        if (x.k === 'div') return div(mul(p, s), mul(q, r));
        const join = x.k === 'add' ? add : sub;
        return equal(q, s) ? div(join(p, r), q) : div(join(mul(p, s), mul(r, q)), mul(q, s));
      }
    }
  };
  return go(e);
}

/** A whole number whenever n is one. */
function wholeValued(e: Expr): boolean {
  switch (e.k) {
    case 'num':
      return Number.isSafeInteger(e.v);
    case 'var':
      return e.n === 'n';
    case 'neg':
      return wholeValued(e.a);
    case 'add':
    case 'sub':
    case 'mul':
      return wholeValued(e.a) && wholeValued(e.b);
    case 'pow':
      return wholeValued(e.a) && e.b.k === 'num' && Number.isInteger(e.b.v) && e.b.v >= 0;
    default:
      return false;
  }
}

const PIECES = 16;

export interface Tail {
  /** The formula in t, or null if it could not be written that way. */
  form: IntervalFn | null;
  /** Is there certainly a value at every whole n ≥ N (or, with `real`, at every real n ≥ N)? */
  defined: (N: number, real?: boolean) => boolean;
  /** Certain bounds for all terms from N on, or null if there are none. */
  bounds: (N: number, cuts?: number) => { lo: number; hi: number } | null;
}

const reach = (N: number) => (1 / N) * (1 + 2 ** -50);

export function tailOf(source: Expr): Tail {
  const e = nameDecimals(source);
  const forms = new Map<Expr, IntervalFn | null>();
  const formOf = (x: Expr): IntervalFn | null => {
    let f = forms.get(x);
    if (f === undefined) {
      try {
        f = compileInterval(simplify(atInfinity(x)), { v: 't', zero: 0, whole: true });
      } catch {
        f = null;
      }
      forms.set(x, f);
    }
    return f;
  };
  const known = new Map<string, boolean>();

  const defined = (N: number, real = false): boolean => {
    const key = `${N}|${real}`;
    const old = known.get(key);
    if (old !== undefined) return old;
    /** Does the test hold on every piece of the tail? Only asked of formulas already shown to have values. */
    const all = (x: Expr, ok: (v: Iv) => boolean) => {
      const f = formOf(x);
      if (!f) return false;
      for (let k = 0; k < PIECES; k++) {
        const v = f.on((k / PIECES) * reach(N), ((k + 1) / PIECES) * reach(N));
        if (!v || !ok(v)) return false;
      }
      return true;
    };
    const sign = (x: Expr): 1 | -1 | 0 => {
      const same = (s: number) => (s > 0 ? 1 : s < 0 ? -1 : 0);
      switch (x.k) {
        case 'num':
          return same(x.v);
        case 'const':
          return 1;
        case 'var':
          return x.n === 'n' ? 1 : same(Number(x.n.slice(1)));
        case 'neg':
          return same(-sign(x.a));
        case 'mul':
        case 'div':
          return same(sign(x.a) * sign(x.b));
        case 'pow':
          if (sign(x.a) > 0) return 1;
          break;
        case 'fn':
          if (x.f === 'exp' || x.f === 'cosh') return 1;
          if (x.f === 'sqrt' && sign(x.a) > 0) return 1;
          if (x.f === 'abs' && sign(x.a)) return 1;
          if (x.f === 'cbrt' || x.f === 'sinh' || x.f === 'tanh' || x.f === 'atan') return sign(x.a);
          if (x.f === 'ln' || x.f === 'log10') return sign({ k: 'sub', a: x.a, b: num(1) });
      }
      return all(x, (v) => v.lo > 0) ? 1 : all(x, (v) => v.hi < 0) ? -1 : 0;
    };
    const good = (x: Expr): boolean => {
      switch (x.k) {
        case 'num':
        case 'const':
        case 'var':
          return true;
        case 'neg':
          return good(x.a);
        case 'add':
        case 'sub':
        case 'mul':
          return good(x.a) && good(x.b);
        case 'div':
          return good(x.a) && good(x.b) && sign(x.b) !== 0;
        case 'pow': {
          if (!good(x.a) || !good(x.b)) return false;
          if (sign(x.a) > 0) return true;
          if (dependsOn(x.b, 'n')) return !real && !dependsOn(x.a, 'n') && wholeValued(x.b) && sign(x.a) !== 0;
          const c = compileInterval(x.b).at(0);
          if (!c) return false;
          if (c.lo === c.hi && Number.isSafeInteger(c.lo)) return c.lo >= 0 || sign(x.a) !== 0;
          return c.lo > 0 && all(x.a, (v) => v.lo >= 0);
        }
        case 'fn': {
          if (!good(x.a)) return false;
          switch (x.f) {
            case 'ln':
            case 'log10':
              return sign(x.a) > 0;
            case 'sqrt':
              return sign(x.a) > 0 || all(x.a, (v) => v.lo >= 0);
            case 'asin':
            case 'acos':
              return all(x.a, (v) => v.lo >= -1 && v.hi <= 1);
            case 'tan':
            case 'sec':
              return sign({ k: 'fn', f: 'cos', a: x.a }) !== 0;
            case 'csc':
            case 'cot':
              return sign({ k: 'fn', f: 'sin', a: x.a }) !== 0;
            // continuous as well, when n may be any real number
            case 'sign':
              return !real || sign(x.a) !== 0;
            default:
              return true;
          }
        }
      }
    };
    const answer = good(e);
    known.set(key, answer);
    return answer;
  };

  const form = formOf(e);
  return {
    form,
    defined,
    bounds: (N, cuts = 32) => {
      if (!form || !defined(N)) return null;
      let [lo, hi] = [Infinity, -Infinity];
      for (let k = 0; k < cuts; k++) {
        const p = form.on((k / cuts) * reach(N), ((k + 1) / cuts) * reach(N));
        if (!p || Number.isNaN(p.lo + p.hi)) return null;
        [lo, hi] = [Math.min(lo, p.lo), Math.max(hi, p.hi)];
      }
      return { lo, hi };
    },
  };
}
