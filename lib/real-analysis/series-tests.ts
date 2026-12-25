/**
 * Convergence tests that prove something. The size of the nth term is split as β^n · n^α · (ln n)^λ · R(n),
 * and R is enclosed on the whole tail n ≥ N at once, by interval arithmetic on 0 < 1/n ≤ 1/N. So
 * "converges" and "diverges" are theorems here and not guesses from a few thousand terms.
 */
import { compile1, dependsOn, diff, div, evaluate, fn, mul, num, pow, simplify, sub, type Expr } from '@/lib/calculus/expr';
import { atInfinity } from './duel';
import { compileInterval, iv, type Iv } from './interval';

export type SeriesVerdict = 'converges' | 'absolutely' | 'diverges' | 'silent';
export interface TestResult {
  id: 'terms' | 'ratio' | 'root' | 'power' | 'log' | 'alternating';
  name: string;
  verdict: SeriesVerdict;
  says: string;
}

const n: Expr = { k: 'var', n: 'n' };
const TAILS = [10, 100, 1000, 1e5, 1e7];

type Tail = (N: number) => Iv | null;
/** Bounds valid for every whole n ≥ N, or null if the formula is undefined there. */
function tail(e: Expr): Tail | null {
  try {
    const f = compileInterval(simplify(atInfinity(simplify(e))), { v: 't', zero: 0, whole: true });
    return (N) => {
      // split a little: one interval for the whole tail is often too crude
      let out: Iv | null = null;
      const cuts = 32;
      for (let k = 0; k < cuts; k++) {
        const p = f.on(k / (cuts * N), (k + 1) / (cuts * N));
        if (p) out = out ? iv(Math.min(out.lo, p.lo), Math.max(out.hi, p.hi)) : p;
      }
      return out && Number.isNaN(out.lo + out.hi) ? null : out;
    };
  } catch {
    return null;
  }
}
const show = (v: number) => String(Number(v.toPrecision(3)));
const up = (v: number) => show(v * 1.01);

/** The minus sign to be split off from a constant such as −1 or −0.5. */
const minus = (b: Expr) => (b.k === 'num' && b.v < 0 ? -b.v : b.k === 'neg' && !dependsOn(b.a, 'n') ? evaluate(b.a, {}) : null);
/** The exponent changes parity at every step: n, or n plus a whole number. */
const everyOther = (e: Expr) => {
  const rest = simplify(sub(e, n));
  return rest.k === 'num' && Number.isInteger(rest.v);
};
/** Take a factor (−1)ⁿ (or (−c)ⁿ) out: what is left, if the series alternates. */
function withoutSign(e: Expr): Expr | null {
  if (e.k === 'pow') {
    const c = minus(e.a);
    return c !== null && everyOther(e.b) ? (c === 1 ? num(1) : pow(num(c), e.b)) : null;
  }
  if (e.k === 'neg') return withoutSign(e.a);
  if (e.k === 'mul' || e.k === 'div') {
    const [a, b] = [withoutSign(e.a), withoutSign(e.b)];
    if (!a === !b) return null;
    const [p, q] = [a ?? e.a, b ?? e.b];
    return e.k === 'mul' ? mul(p, q) : div(p, q);
  }
  return null;
}

interface Growth {
  /** Size = beta^n · n^alpha · (ln n)^logs · |rest|. */
  beta: number;
  alpha: number;
  logs: number;
  rest: Expr[];
}
const flat = (rest: Expr[] = []): Growth => ({ beta: 1, alpha: 0, logs: 0, rest });

function growth(e: Expr): Growth {
  if (!dependsOn(e, 'n')) return flat([e]);
  switch (e.k) {
    case 'var':
      return { ...flat(), alpha: 1 };
    case 'neg':
      return growth(e.a);
    case 'mul':
    case 'div': {
      const [a, b] = [growth(e.a), growth(e.b)];
      const s = e.k === 'mul' ? 1 : -1;
      return { beta: a.beta * b.beta ** s, alpha: a.alpha + s * b.alpha, logs: a.logs + s * b.logs, rest: [...a.rest, ...b.rest.map((r) => (s > 0 ? r : div(num(1), r)))] };
    }
    case 'pow': {
      if (!dependsOn(e.b, 'n')) return raise(growth(e.a), evaluate(e.b, {}));
      if (dependsOn(e.a, 'n')) break;
      const g = geometric(Math.abs(evaluate(e.a, {})), e.b);
      if (g) return g;
      break;
    }
    case 'fn':
      if (e.f === 'sqrt') return raise(growth(e.a), 0.5);
      if (e.f === 'cbrt') return raise(growth(e.a), 1 / 3);
      if (e.f === 'abs') return growth(e.a);
      if (e.f === 'exp') {
        const g = geometric(Math.E, e.a);
        if (g) return g;
      }
      if (e.f === 'ln' && e.a.k === 'var') return { ...flat(), logs: 1 };
  }
  // anything else: guess the power it grows like, then keep the guess only if it is proved
  const f = compile1(e, 'n');
  const guess = Math.round((6 * Math.log(Math.abs(f(40000) / f(400)))) / Math.log(100)) / 6;
  if (Number.isFinite(guess) && guess !== 0 && Math.abs(guess) <= 60) {
    const rest = mul(e, pow(n, num(-guess)));
    const b = sizeOf(tail(rest)?.(1000) ?? null);
    if (b && b.lo > 0 && Number.isFinite(b.hi)) return { ...flat([rest]), alpha: guess };
  }
  return flat([e]);
}
const raise = (g: Growth, c: number): Growth => ({ beta: g.beta ** c, alpha: g.alpha * c, logs: g.logs * c, rest: g.rest.map((r) => pow(fn('abs', r), num(c))) });
function geometric(base: number, exponent: Expr): Growth | null {
  const step = simplify(diff(exponent, 'n'));
  if (dependsOn(step, 'n') || !(base > 0)) return null;
  const k = evaluate(step, {});
  return { ...flat([num(base ** evaluate(exponent, { n: 0 }))]), beta: base ** k };
}
const sizeOf = (v: Iv | null): { lo: number; hi: number } | null => v && { lo: v.lo > 0 ? v.lo : v.hi < 0 ? -v.hi : 0, hi: Math.max(Math.abs(v.lo), Math.abs(v.hi)) };

export function testSeries(a: Expr): TestResult[] {
  const out: TestResult[] = [];
  const push = (id: TestResult['id'], name: string, verdict: SeriesVerdict, says: string) => out.push({ id, name, verdict, says });
  const plain = withoutSign(a);
  const g = growth(plain ?? a);
  const tails = g.rest.map(tail);
  /** Bounds for |R| from N on, and whether R keeps one sign there. */
  const rest = (N: number) => {
    const out = { lo: 1, hi: 1, signed: true };
    for (const t of tails) {
      const v = t?.(N) ?? null;
      const s = sizeOf(v);
      if (!v || !s) return { lo: 0, hi: Infinity, signed: false };
      out.lo *= s.lo;
      out.hi *= s.hi;
      out.signed &&= s.lo > 0;
    }
    return out;
  };
  const from = (ok: (r: ReturnType<typeof rest>, N: number) => boolean) => {
    for (const N of TAILS) {
      const r = rest(N);
      if (ok(r, N)) return { N, ...r };
    }
    return null;
  };
  const near = (x: number, y: number) => Math.abs(x - y) < 1e-9;
  const steady = near(g.beta, 1);
  const low = from((r) => r.lo > 0);
  const high = from((r) => Number.isFinite(r.hi));

  const grows = g.beta > 1 + 1e-9 || (steady && (g.alpha > 1e-9 || (near(g.alpha, 0) && g.logs > -1e-9)));
  push('terms', 'Do the terms go to 0?', low && grows ? 'diverges' : 'silent',
    low && grows ? `No. From some place on every term is at least ${show(steady && near(g.alpha, 0) && near(g.logs, 0) ? low.lo * 0.99 : 1)} in size, so the sum cannot settle.` : high && !grows ? 'Yes, they do. That alone decides nothing.' : 'This could not be shown, so it decides nothing.');

  // |a(n+1)/a(n)| ≤ β · (1 + 1/N)^α · (ln(N+1)/ln N)^λ · max R / min R, for every n ≥ N
  const swing = (N: number) => (1 + 1 / N) ** Math.abs(g.alpha) * (Math.log(N + 1) / Math.log(N)) ** Math.abs(g.logs);
  const falls = steady ? null : from((r, N) => r.lo > 0 && g.beta * swing(N) * (r.hi / r.lo) < 1);
  const rises = steady || falls ? null : from((r, N) => r.lo > 0 && (g.beta / swing(N)) * (r.lo / r.hi) > 1);
  push('ratio', 'Ratio test', falls ? 'absolutely' : rises ? 'diverges' : 'silent',
    falls ? `From n = ${falls.N} on each term is less than ${Math.min(0.9999, Math.ceil(g.beta * swing(falls.N) * (falls.hi / falls.lo) * 1000) / 1000)} times the one before. A geometric series wins.`
      : rises ? `From n = ${rises.N} on each term is larger than the one before.` : steady ? 'The ratio tends to 1, or has no limit, and then this test says nothing.' : 'The ratio jumps about too much to be kept away from 1.');

  // the nth root: β · n^(α/n) · …, and n^(1/n) falls towards 1 from n = 3 on
  const rootTop = (r: { hi: number }, N: number) => g.beta * N ** (Math.max(0, g.alpha) / N) * Math.max(1, Math.log(N)) ** (Math.max(0, g.logs) / N) * Math.max(1, r.hi) ** (1 / N);
  const inside = steady ? null : from((r, N) => rootTop(r, N) < 1);
  const beyond = !steady && g.beta > 1 && low;
  push('root', 'Root test', inside ? 'absolutely' : beyond ? 'diverges' : 'silent',
    inside ? `From n = ${inside.N} on the nth root is below ${Math.min(0.9999, Math.ceil(rootTop(inside, inside.N) * 1000) / 1000)}.` : beyond ? `The nth root tends to ${show(g.beta)}, above 1.` : 'The nth root tends to 1, or could not be kept away from it.');

  let power: [SeriesVerdict, string] = ['silent', 'No power of n settles it.'];
  if (g.beta < 1 - 1e-9 && high) power = ['silent', 'The terms fall faster than every power. The ratio test is the one to use.'];
  else if (steady && high && g.alpha < -1 - 1e-9) {
    const plainPower = g.logs < 1e-9;
    const p = plainPower ? -g.alpha : (1 - g.alpha) / 2;
    // (ln n)^λ / n^d is largest at n = e^(λ/d)
    const d = -g.alpha - p;
    const cap = high.hi * (plainPower ? 1 : (g.logs / (Math.E * d)) ** g.logs);
    power = ['absolutely', `From n = ${high.N} on the terms stay below ${up(Math.max(cap, 1e-9))}/n^${show(p)}, and ${show(p)} is more than 1.`];
  } else if (steady && low && low.signed && !plain && (g.alpha > -1 + 1e-9 || (near(g.alpha, -1) && g.logs > -1e-9))) {
    power = ['diverges', near(g.alpha, -1) && near(g.logs, 0) ? `From n = ${low.N} on the terms stay above ${show(low.lo * 0.99)}/n, and the harmonic series diverges.` : 'In the end the terms are larger than 1/n, and the harmonic series diverges.'];
  }
  push('power', 'Compare with 1/n^p', ...power);

  if (g.logs !== 0) {
    let log: [SeriesVerdict, string] = ['silent', 'The powers of n decide this one.'];
    if (steady && near(g.alpha, -1) && high && g.logs < -1 - 1e-9) log = ['absolutely', `Runs of doubling length add up to at most a multiple of 1/k^${show(-g.logs)}, and ${show(-g.logs)} is more than 1.`];
    else if (steady && near(g.alpha, -1) && low?.signed && !plain && g.logs > -1 - 1e-9) log = ['diverges', 'Runs of doubling length add up to at least a multiple of 1/k, and those add up to infinity.'];
    push('log', 'Condensation', ...log);
  }

  if (plain) {
    let shrinks: number | null = null;
    try {
      // compare n²·f′, which does not fade away, with 0
      const slope = diff(simplify(plain), 'n');
      const start = [mul(slope, pow(n, num(2))), slope].map(tail).flatMap((t) => TAILS.filter((N) => (t?.(N)?.hi ?? 1) <= 0));
      const sign = [plain].map(tail).flatMap((t) => TAILS.filter((N) => (t?.(N)?.lo ?? -1) >= 0));
      if (start.length && sign.length) shrinks = Math.max(Math.min(...start), Math.min(...sign));
    } catch {
      shrinks = null;
    }
    const fades = high && (g.beta < 1 - 1e-9 || (steady && (g.alpha < -1e-9 || (near(g.alpha, 0) && g.logs < -1e-9))));
    const done = shrinks !== null && fades;
    push('alternating', 'Alternating test', done ? 'converges' : 'silent', done ? `The signs alternate, and from n = ${shrinks} on the sizes only shrink, towards 0.` : 'The signs alternate, but steady shrinking to 0 could not be shown.');
  } else push('alternating', 'Alternating test', 'silent', 'Only for signs that alternate, with a factor such as (−1)^n in front.');
  return out;
}

/** The strongest conclusion any test reached. */
export function conclude(results: readonly TestResult[]): SeriesVerdict {
  const has = (v: SeriesVerdict) => results.some((r) => r.verdict === v);
  return has('absolutely') ? 'absolutely' : has('converges') ? 'converges' : has('diverges') ? 'diverges' : 'silent';
}

/** Cauchy's condensation: the terms of Σ 1/n^p gathered in runs 2^k … 2^(k+1) − 1, whose totals nearly form a geometric series. */
export function condensed(p: number, runs: number): { from: number; to: number; sum: number; cap: number }[] {
  return Array.from({ length: runs }, (_, k) => {
    const [from, to] = [2 ** k, 2 ** (k + 1) - 1];
    let sum = 0;
    for (let i = to; i >= from; i--) sum += i ** -p;
    return { from, to, sum, cap: 2 ** (k * (1 - p)) };
  });
}

/** Euler–Maclaurin: Σ_{n ≤ N} 1/n^p for N far too large to add up. */
export function powerSum(p: number, N: number): number {
  const M = 200;
  let s = 0;
  if (N <= M) {
    for (let i = Math.floor(N); i >= 1; i--) s += i ** -p;
    return s;
  }
  for (let i = M; i >= 1; i--) s += i ** -p;
  const area = Math.abs(p - 1) < 1e-9 ? Math.log(N / M) : (N ** (1 - p) - M ** (1 - p)) / (1 - p);
  const d = (x: number) => (-p * x ** (-p - 1)) / 12;
  return s + area + (N ** -p - M ** -p) / 2 + d(N) - d(M);
}

/* ------------------------------------------------------------------ a tower of blocks */

/** How far each block's right end reaches; block 0 is at the top, each is `length` long and rests on the next. The table ends at 0. */
export interface TowerCheck {
  stands: boolean;
  /** The first level that tips: the blocks 0…k fall off block k + 1 (or off the table). */
  tipsAt: number | null;
  /** Centre of mass of blocks 0…k. */
  centres: number[];
}
export function checkTower(ends: readonly number[], length = 1): TowerCheck {
  const centres: number[] = [];
  let sum = 0;
  let tipsAt: number | null = null;
  ends.forEach((end, k) => {
    sum += end - length / 2;
    const c = sum / (k + 1);
    centres.push(c);
    const support = k + 1 < ends.length ? ends[k + 1] : 0;
    const back = k + 1 < ends.length ? ends[k + 1] - length : -Infinity;
    if (tipsAt === null && (c > support + 1e-9 || c < back - 1e-9)) tipsAt = k;
  });
  return { stands: tipsAt === null, tipsAt, centres };
}
/** The furthest a tower with one block at each level can lean: ½(1 + ½ + … + 1/n) block lengths. */
export function bestTower(count: number, length = 1): number[] {
  const ends = new Array<number>(count);
  let reach = 0;
  for (let k = count - 1; k >= 0; k--) {
    reach += length / (2 * (k + 1));
    ends[k] = reach;
  }
  return ends;
}
/** The number of blocks needed to lean out this many block lengths. */
export function blocksFor(lengths: number): number {
  if (lengths <= 0) return 0;
  // H(n) ≥ 2·lengths, with H(n) = ln n + γ + 1/(2n) − …
  const GAMMA = 0.5772156649015329;
  if (lengths < 6) {
    let [n, h] = [0, 0];
    while (h < 2 * lengths - 1e-12) h += 1 / ++n;
    return n;
  }
  return Math.exp(2 * lengths - GAMMA) - 0.5;
}
