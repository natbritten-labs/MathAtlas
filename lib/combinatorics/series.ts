import { bigGcd, frac, kernel, ratio } from './exact';
import type { Poly } from './poly';
import { content, polyAdd, polyAt, polyDivide, polyGcd, polyMul, polyText, roots, trim } from './poly';

/**
 * A machine that counts. The reader describes a family of objects as an equation, such as
 * "T = Z * Seq(T)", and the machine works out how many there are of each size. Then it looks for a
 * polynomial equation, a recurrence and the growth rate behind the numbers.
 */

/* Reading a description. */

type Node =
  | { kind: 'number'; value: bigint }
  | { kind: 'atom' }
  | { kind: 'name'; name: string }
  | { kind: 'sum' | 'product'; parts: Node[] }
  | { kind: 'build'; how: Builder; of: Node };
type Builder = 'seq' | 'set' | 'distinct' | 'cycle';

export interface Spec {
  names: string[];
  rules: Map<string, Node>;
}
export type Outcome<T> = { ok: true; value: T } | { ok: false; error: string };
const fail = (error: string) => ({ ok: false as const, error });

const BUILDERS: Record<string, Builder> = { seq: 'seq', set: 'set', multiset: 'set', distinct: 'distinct', cyc: 'cycle', cycle: 'cycle' };

class ReadError extends Error {}

/** One rule to a line, or separated by semicolons. The first name is the family that gets counted. */
export function readSpec(text: string): Outcome<Spec> {
  const lines = text.split(/[;\n]/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return fail('write a rule such as T = Z * Seq(T)');
  if (text.length > 400 || lines.length > 6) return fail('keep it to six rules and 400 characters');
  const rules = new Map<string, Node>();
  try {
    for (const line of lines) {
      const m = /^([A-Za-z][A-Za-z0-9]*)\s*=\s*(.+)$/.exec(line);
      if (!m) return fail(`“${line}” is not a rule: start with a name and an equals sign`);
      if (m[1] === 'Z' || m[1] === 'z' || BUILDERS[m[1].toLowerCase()]) return fail(`${m[1]} already has a meaning, so pick another name`);
      if (rules.has(m[1])) return fail(`${m[1]} has two rules`);
      rules.set(m[1], readExpression(m[2]));
    }
  } catch (e) {
    if (e instanceof ReadError) return fail(e.message);
    throw e;
  }
  const missing = new Set<string>();
  const look = (n: Node): void => {
    if (n.kind === 'name' && !rules.has(n.name)) missing.add(n.name);
    if ('parts' in n) n.parts.forEach(look);
    if ('of' in n) look(n.of);
  };
  rules.forEach(look);
  if (missing.size) return fail(`${[...missing][0]} has no rule of its own`);
  return { ok: true, value: { names: [...rules.keys()], rules } };
}

function readExpression(text: string): Node {
  const tokens = text.match(/[A-Za-z][A-Za-z0-9]*|\d+|[+*×·^()]|\S/g) ?? [];
  let i = 0;
  const peek = () => tokens[i];
  const sum = (): Node => {
    const parts = [product()];
    while (peek() === '+') {
      i++;
      parts.push(product());
    }
    return parts.length === 1 ? parts[0] : { kind: 'sum', parts };
  };
  const product = (): Node => {
    const parts = [power()];
    for (;;) {
      const t = peek();
      if (t === '*' || t === '×' || t === '·') i++;
      else if (t === undefined || !/^[A-Za-z0-9(]/.test(t)) break;
      parts.push(power());
    }
    return parts.length === 1 ? parts[0] : { kind: 'product', parts };
  };
  const power = (): Node => {
    const base = atom();
    if (peek() !== '^') return base;
    i++;
    const t = tokens[i++];
    if (!t || !/^\d+$/.test(t) || Number(t) > 12) throw new ReadError('a power has to be a whole number up to 12');
    const k = Number(t);
    return k === 0 ? { kind: 'number', value: BigInt(1) } : { kind: 'product', parts: new Array<Node>(k).fill(base) };
  };
  const atom = (): Node => {
    const t = tokens[i++];
    if (t === undefined) throw new ReadError('the rule stops too soon');
    if (/^\d+$/.test(t)) {
      if (t.length > 4) throw new ReadError('use numbers below 10,000');
      return { kind: 'number', value: BigInt(t) };
    }
    if (t === '(') {
      const inner = sum();
      if (tokens[i++] !== ')') throw new ReadError('a bracket is not closed');
      return inner;
    }
    if (/^[A-Za-z]/.test(t)) {
      if (t === 'Z' || t === 'z') return { kind: 'atom' };
      const how = BUILDERS[t.toLowerCase()];
      if (!how) return { kind: 'name', name: t };
      if (tokens[i++] !== '(') throw new ReadError(`write ${t}( … ) with brackets`);
      const inner = sum();
      if (tokens[i++] !== ')') throw new ReadError('a bracket is not closed');
      return { kind: 'build', how, of: inner };
    }
    throw new ReadError(`“${t}” means nothing here`);
  };
  const out = sum();
  if (i < tokens.length) throw new ReadError(`“${tokens[i]}” does not fit there`);
  return out;
}

/* Counting. */

type Series = bigint[];
const times = (a: Series, b: Series, n: number): Series => {
  const out = new Array<bigint>(n + 1).fill(BigInt(0));
  for (let i = 0; i <= n; i++) if (a[i]) for (let j = 0; i + j <= n; j++) if (b[j]) out[i + j] += a[i] * b[j];
  return out;
};
const one = (n: number): Series => Array.from({ length: n + 1 }, (_, i) => (i ? BigInt(0) : BigInt(1)));
/** 1 / (1 − a), for a without a constant term. */
const sequence = (a: Series, n: number): Series => {
  const out = one(n);
  for (let m = 1; m <= n; m++) for (let k = 1; k <= m; k++) if (a[k]) out[m] += a[k] * out[m - k];
  return out;
};
/** From n·c_n = Σ b_k c_(n−k): the exponential of Σ b_k z^k / k. */
const fromPowerSums = (b: Series, n: number): Series => {
  const out = one(n);
  for (let m = 1; m <= n; m++) {
    let s = BigInt(0);
    for (let k = 1; k <= m; k++) s += b[k] * out[m - k];
    out[m] = s / BigInt(m);
  }
  return out;
};
const choose = (a: Series, n: number, distinct: boolean): Series => {
  const b = new Array<bigint>(n + 1).fill(BigInt(0));
  for (let d = 1; d <= n; d++) if (a[d]) for (let k = 1; k * d <= n; k++) b[k * d] += (distinct && k % 2 === 0 ? -BigInt(1) : BigInt(1)) * BigInt(d) * a[d];
  return fromPowerSums(b, n);
};
const totient = (n: number): number => {
  let r = n;
  let m = n;
  for (let p = 2; p * p <= m; p++) if (m % p === 0) {
    while (m % p === 0) m /= p;
    r -= r / p;
  }
  return m > 1 ? r - r / m : r;
};
/** Necklaces: Σ φ(k)/k log 1/(1 − a(z^k)). */
const ring = (a: Series, n: number): Series => {
  // m · [z^m] log 1/(1 − a), which is whole.
  const s = sequence(a, n);
  const logs = new Array<bigint>(n + 1).fill(BigInt(0));
  for (let m = 1; m <= n; m++) for (let k = 1; k <= m; k++) logs[m] += BigInt(k) * a[k] * s[m - k];
  const out = new Array<bigint>(n + 1).fill(BigInt(0));
  for (let m = 1; m <= n; m++) {
    let t = BigInt(0);
    for (let k = 1; k <= m; k++) if (m % k === 0) t += BigInt(totient(k)) * logs[m / k];
    out[m] = t / BigInt(m);
  }
  return out;
};

const TOO_BIG = BigInt(10) ** BigInt(400);

/** How many objects there are of each size from 0 to n. */
export function countSpec(spec: Spec, n: number): Outcome<bigint[]> {
  let values = new Map<string, Series>(spec.names.map((k) => [k, new Array<bigint>(n + 1).fill(BigInt(0))]));
  let empty: string | null = null;
  const evaluate = (node: Node): Series => {
    switch (node.kind) {
      case 'number': return one(n).map((v) => v * node.value);
      case 'atom': return one(n).map((_, i) => (i === 1 ? BigInt(1) : BigInt(0)));
      case 'name': return values.get(node.name)!;
      case 'sum': return node.parts.map(evaluate).reduce((a, b) => a.map((v, i) => v + b[i]));
      case 'product': return node.parts.map(evaluate).reduce((a, b) => times(a, b, n));
      case 'build': {
        const a = evaluate(node.of);
        if (a[0] !== BigInt(0)) {
          empty = node.how;
          return one(n);
        }
        return node.how === 'seq' ? sequence(a, n) : node.how === 'cycle' ? ring(a, n) : choose(a, n, node.how === 'distinct');
      }
    }
  };
  const rounds = (n + 2) * (spec.names.length + 1);
  for (let r = 0; r < rounds; r++) {
    empty = null;
    const next = new Map(spec.names.map((k) => [k, evaluate(spec.rules.get(k)!)]));
    if (empty) return fail(`${{ seq: 'Seq', set: 'Set', distinct: 'Distinct', cycle: 'Cyc' }[empty as Builder]} is applied to something of size 0, which could be repeated for ever`);
    const same = spec.names.every((k) => next.get(k)!.every((v, i) => v === values.get(k)![i]));
    values = next;
    if (same) return { ok: true, value: values.get(spec.names[0])! };
    if (spec.names.some((k) => values.get(k)!.some((v) => v > TOO_BIG))) break;
  }
  return fail('these rules never settle: some size has infinitely many objects');
}

/* Looking for structure in the numbers. */

const P = 67108859;
const mod = (x: bigint): number => Number(((x % BigInt(P)) + BigInt(P)) % BigInt(P));
const powMod = (b: number, e: number): number => {
  let [r, x] = [1, b];
  for (let k = e; k; k = Math.floor(k / 2)) {
    if (k % 2) r = (r * x) % P;
    x = (x * x) % P;
  }
  return r;
};

/** Whether the columns are independent modulo a prime, a quick test that rules out most guesses. */
function independent(rows: readonly (readonly bigint[])[], columns: number): boolean {
  const a = rows.map((r) => r.map(mod));
  let row = 0;
  for (let c = 0; c < columns; c++) {
    const p = a.findIndex((r, i) => i >= row && r[c]);
    if (p < 0) return false;
    [a[row], a[p]] = [a[p], a[row]];
    const inv = powMod(a[row][c], P - 2);
    for (let i = row + 1; i < a.length; i++) if (a[i][c]) {
      const by = (a[i][c] * inv) % P;
      for (let j = c; j < columns; j++) a[i][j] = (a[i][j] + (P - by) * a[row][j]) % P;
    }
    row++;
  }
  return true;
}

function relation(rows: readonly (readonly bigint[])[], columns: number): bigint[] | null {
  if (independent(rows, columns)) return null;
  const found = kernel(rows.map((r) => r.map((v) => frac(v))), columns);
  return found[0] ?? null;
}

/** How many more equations than unknowns a guess must satisfy before it is believed. */
const SPARE = 8;

/**
 * A polynomial equation c₀(z) + c₁(z) F + c₂(z) F² + … = 0 that every known term obeys, of the
 * lowest degree in F, or null. It is a pattern found in the terms, not a proof.
 */
export function guessEquation(a: readonly bigint[], most = 3): bigint[][] | null {
  const n = a.length - 1;
  const powers: Series[] = [one(n)];
  for (let deg = 1; deg <= most; deg++) {
    powers.push(times(powers[deg - 1], [...a], n));
    for (let dz = 0; (deg + 1) * (dz + 1) + SPARE <= n + 1 && dz <= (deg === 1 ? 20 : 8); dz++) {
      const columns = (deg + 1) * (dz + 1);
      const rows = Array.from({ length: n + 1 }, (_, m) => powers.flatMap((p) => Array.from({ length: dz + 1 }, (_, k) => (m >= k ? p[m - k] : BigInt(0)))));
      const v = relation(rows, columns);
      if (!v) continue;
      let eq = Array.from({ length: deg + 1 }, (_, d) => trim(v.slice(d * (dz + 1), (d + 1) * (dz + 1))));
      const g = eq.reduce((x, y) => polyGcd(x, y), [] as bigint[]);
      if (g.length > 1) eq = eq.map((p) => polyDivide(p, g) ?? p);
      while (eq.length > 2 && !eq[eq.length - 1].length) eq.pop();
      const c = eq.reduce((x, p) => bigGcd(x, content(p)), BigInt(0)) || BigInt(1);
      return eq.map((p) => p.map((q) => q / c));
    }
  }
  return null;
}

/** Whole-number polynomials q₀, …, q_r in n with Σ q_i(n) a(n + i) = 0 for every known term, of the fewest coefficients, or null. */
export function guessRecurrence(a: readonly bigint[], mostOrder = 4, mostDegree = 5): bigint[][] | null {
  const shapes: [number, number][] = [];
  for (let r = 1; r <= mostOrder; r++) for (let d = 0; d <= mostDegree; d++) shapes.push([r, d]);
  shapes.sort((x, y) => (x[0] + 1) * (x[1] + 1) - (y[0] + 1) * (y[1] + 1) || x[0] - y[0]);
  for (const [r, d] of shapes) {
    const columns = (r + 1) * (d + 1);
    if (a.length - r < columns + SPARE) continue;
    const rows = Array.from({ length: a.length - r }, (_, n) => Array.from({ length: r + 1 }, (_, i) => Array.from({ length: d + 1 }, (_, k) => a[n + i] * BigInt(n) ** BigInt(k))).flat());
    const v = relation(rows, columns);
    if (!v) continue;
    let q = Array.from({ length: r + 1 }, (_, i) => trim(v.slice(i * (d + 1), (i + 1) * (d + 1))));
    if (!q[r].length) continue;
    const g = q.reduce((x, y) => polyGcd(x, y), [] as bigint[]);
    if (g.length > 1) q = q.map((p) => polyDivide(p, g) ?? p);
    const c = (q.reduce((x, p) => bigGcd(x, content(p)), BigInt(0)) || BigInt(1)) * (q[r][q[r].length - 1] < BigInt(0) ? -BigInt(1) : BigInt(1));
    return q.map((p) => p.map((t) => t / c));
  }
  return null;
}

/** The largest polynomial s with s² dividing p, found among powers of z and of the factors of gcd(p, p′). */
function squarePart(p: Poly): bigint[] {
  let s: bigint[] = [BigInt(1)];
  let rest = trim(p);
  while (rest.length > 2 && rest[0] === BigInt(0) && rest[1] === BigInt(0)) {
    s = [BigInt(0), ...s];
    rest = rest.slice(2);
  }
  const d = trim(rest.slice(1).map((c, i) => c * BigInt(i + 1)));
  const g = polyGcd(rest, d);
  if (g.length > 1 && polyDivide(rest, polyMul(g, g))) s = polyMul(s, g);
  return s;
}

export interface Closed {
  /** The closed form as text for MathText, or null when the equation has degree three or more. */
  form: string | null;
  degree: number;
  equation: bigint[][];
  /** The polynomials whose zeros are the possible singularities. */
  walls: bigint[][];
}

const wrap = (p: Poly) => (trim(p).filter(Boolean).length > 1 ? `(${polyText(p)})` : polyText(p));

/** Solve the equation for F, choosing the root that starts with the right terms. */
export function closedForm(equation: bigint[][], a: readonly bigint[]): Closed {
  const degree = equation.length - 1;
  if (degree === 1) {
    let [top, bottom] = [equation[0].map((c) => -c), equation[1]];
    if ((bottom.find((c) => c !== BigInt(0)) ?? BigInt(1)) < BigInt(0)) [top, bottom] = [top.map((c) => -c), bottom.map((c) => -c)];
    const plain = bottom.length === 1 && bottom[0] === BigInt(1);
    return { degree, equation, form: plain ? polyText(top) : `${wrap(top)} / ${wrap(bottom)}`, walls: [bottom] };
  }
  if (degree === 2) {
    const [C, B, A] = equation;
    const inside = polyAdd(polyMul(B, B), polyMul(A, C), -BigInt(4));
    let s = squarePart(inside);
    let root = polyDivide(inside, polyMul(s, s)) ?? inside;
    let square = BigInt(1);
    const c = content(root);
    for (let k = BigInt(2); k * k <= c && k < BigInt(1000); k++) while (c % (square * square * k * k) === BigInt(0)) square *= k;
    root = root.map((v) => v / (square * square));
    s = s.map((v) => v * square);
    // F = (−B ± s√root) / 2A. Compare at a small z with the series itself.
    const z = 1e-3;
    const near = a.reduceRight((t, v) => t * z + Number(v), 0);
    const value = (sign: number) => (-polyAt(B, z) + sign * polyAt(s, z) * Math.sqrt(polyAt(root, z))) / (2 * polyAt(A, z));
    let sign = Math.abs(value(1) - near) <= Math.abs(value(-1) - near) ? BigInt(1) : -BigInt(1);
    let [front, by, bottom] = [B.map((v) => -v), s, A.map((v) => BigInt(2) * v)];
    const g = bigGcd(bigGcd(content(front), content(by)), content(bottom)) || BigInt(1);
    const cancel = polyGcd(polyGcd(front, by), bottom);
    [front, by, bottom] = [front, by, bottom].map((p) => polyDivide(p.map((v) => v / g), cancel.length > 1 ? cancel : [BigInt(1)]) ?? p.map((v) => v / g));
    if ((bottom.find((v) => v !== BigInt(0)) ?? BigInt(1)) < BigInt(0)) {
      [front, bottom] = [front.map((v) => -v), bottom.map((v) => -v)];
      sign = -sign;
    }
    if ((by.find((v) => v !== BigInt(0)) ?? BigInt(1)) < BigInt(0)) {
      by = by.map((v) => -v);
      sign = -sign;
    }
    const factor = by.length === 1 && by[0] === BigInt(1) ? '' : wrap(by);
    const surd = `${factor}√(${polyText(root)})`;
    const top = trim(front).length ? `${polyText(front)} ${sign > BigInt(0) ? '+' : '−'} ${surd}` : `${sign > BigInt(0) ? '' : '−'}${surd}`;
    const whole = bottom.length === 1 && bottom[0] === BigInt(1);
    return { degree, equation, form: whole ? top : `(${top}) / ${wrap(bottom)}`, walls: [root, A] };
  }
  const [d, c, b, x] = equation;
  if (degree === 3) {
    const m = (...ps: Poly[]) => ps.reduce((p, q) => polyMul(p, q), [BigInt(1)] as Poly);
    let disc = m(b, b, c, c);
    disc = polyAdd(disc, m(x, c, c, c), -BigInt(4)) as bigint[];
    disc = polyAdd(disc, m(b, b, b, d), -BigInt(4)) as bigint[];
    disc = polyAdd(disc, m(x, x, d, d), -BigInt(27)) as bigint[];
    disc = polyAdd(disc, m(x, b, c, d), BigInt(18)) as bigint[];
    return { degree, equation, form: null, walls: [disc as bigint[], x] };
  }
  return { degree, equation, form: null, walls: [equation[degree]] };
}

/** "F = z + zF^{2}" style text of the equation, as "… = 0". */
export const equationText = (eq: readonly Poly[], name = 'F'): string => {
  const parts = eq.map((p, k) => ({ p: trim(p), k })).filter(({ p }) => p.length);
  return `${parts.map(({ p, k }, i) => {
    const single = p.filter(Boolean).length === 1;
    const f = k === 0 ? '' : k === 1 ? name : `${name}^{${k}}`;
    let body = !f ? polyText(p) : p.length === 1 && p[0] === BigInt(1) ? f : p.length === 1 && p[0] === -BigInt(1) ? `−${f}` : single ? `${polyText(p)}${f}` : `(${polyText(p)})${f}`;
    if (i === 0) return body;
    if (body.startsWith('−')) return ` − ${body.slice(1)}`;
    if (!f && !single) body = `(${body})`;
    return ` + ${body}`;
  }).join('')} = 0`;
};

export interface Growth {
  /** The size of the singularity nearest 0, with the point itself. */
  radius: number;
  at: [number, number][];
  /** All candidate singularities, for drawing. */
  walls: [number, number][];
  /** a(n) grows like rateⁿ. */
  rate: number;
}

/** The nearest singularity among the zeros of the walls that fits the ratios of the last known terms. */
export function growth(closed: Closed, a: readonly bigint[]): Growth | null {
  const walls = closed.walls.flatMap(roots).filter(([x, y]) => Math.hypot(x, y) > 1e-9);
  const step = closed.degree === 1 ? 1e-9 : 0;
  const measured = observedRate(a);
  if (!walls.length || !measured) return null;
  const sizes = walls.map(([x, y]) => Math.hypot(x, y));
  // For a fraction the nearest pole decides. A branch point must be one the counted branch really meets.
  let radius = Math.min(...sizes);
  if (closed.degree > 1) radius = sizes.reduce((best, r) => (Math.abs(Math.log(1 / r / measured)) < Math.abs(Math.log(1 / best / measured)) ? r : best), sizes[0]);
  return { radius, walls, at: walls.filter((_, i) => Math.abs(sizes[i] - radius) < 1e-6 * radius + step), rate: 1 / radius };
}

/** The growth rate read off the last terms alone, by a root over a long stretch that allows for gaps and for powers of n. */
export function observedRate(a: readonly bigint[]): number | null {
  const last = a.findLastIndex((v) => v > BigInt(0));
  if (last < 8) return null;
  let gap = 0;
  for (let i = last - 1; i >= 0 && a[i] === BigInt(0); i--) gap++;
  const s = gap + 1;
  const m = last - s * Math.floor(last / s / 2);
  if (m <= 0 || a[m] <= BigInt(0) || a[last] <= BigInt(0)) return null;
  const r = ratio(a[last], a[m]) ** (1 / (last - m));
  if (last - s <= 0 || a[last - s] <= BigInt(0)) return r;
  // Ratios r_n ≈ R (1 + α/n): one step of extrapolation removes the α.
  const q = (i: number) => (a[i - s] > BigInt(0) ? ratio(a[i], a[i - s]) : NaN);
  const [r1, r2] = [q(last), q(last - s)];
  const guess = ((last / s) * r1 - (last / s - 1) * r2) ** (1 / s);
  return Number.isFinite(guess) && guess > 0 ? guess : r;
}
