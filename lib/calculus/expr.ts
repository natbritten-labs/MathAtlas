/**
 * A small computer-algebra core for the calculus modules: parse what a reader
 * types ("3x^2 sin(x)", "e^(-x^2)", "x y / (x^2 + y^2)"), evaluate it fast,
 * differentiate it symbolically, and print the result readably.
 *
 * Everything is a plain immutable tree, so demos can show the derivative a
 * reader's own function has, not a numerical approximation of it.
 */

export type RealFnName =
  | 'sin' | 'cos' | 'tan' | 'sec' | 'csc' | 'cot'
  | 'asin' | 'acos' | 'atan'
  | 'sinh' | 'cosh' | 'tanh'
  | 'exp' | 'ln' | 'log10' | 'sqrt' | 'cbrt' | 'abs' | 'sign';

/** The last six are only parsed in the complex dialect, which lib/complex evaluates. */
export type FnName = RealFnName | 'conj' | 'Re' | 'Im' | 'arg' | 'gamma' | 'psi';

type BinOp = 'add' | 'sub' | 'mul' | 'div' | 'pow';

export type Expr =
  | { k: 'num'; v: number }
  | { k: 'const'; n: 'π' | 'e' | 'i' }
  | { k: 'var'; n: string }
  | { k: 'neg'; a: Expr }
  | { k: BinOp; a: Expr; b: Expr }
  | { k: 'fn'; f: FnName; a: Expr };

// ---------------------------------------------------------------- builders

export const num = (v: number): Expr => ({ k: 'num', v });
const variable = (n: string): Expr => ({ k: 'var', n });
const PI: Expr = { k: 'const', n: 'π' };
const E: Expr = { k: 'const', n: 'e' };
const IMAGINARY: Expr = { k: 'const', n: 'i' };
const ZERO = num(0);
const ONE = num(1);
const TWO = num(2);

const isNum = (e: Expr): e is { k: 'num'; v: number } => e.k === 'num';
/** Not a type guard: failing it must not narrow `e` away from numbers. */
const isVal = (e: Expr, v: number): boolean => e.k === 'num' && e.v === v;

/** Smart constructors: fold constants and drop identities as trees are built. */
export function add(a: Expr, b: Expr): Expr {
  if (isNum(a) && isNum(b)) return num(a.v + b.v);
  if (isVal(a, 0)) return b;
  if (isVal(b, 0)) return a;
  if (b.k === 'neg') return sub(a, b.a);
  if (isNum(b) && b.v < 0) return sub(a, num(-b.v));
  return collect(a, b, 1) ?? { k: 'add', a, b };
}

export function sub(a: Expr, b: Expr): Expr {
  if (isNum(a) && isNum(b)) return num(a.v - b.v);
  if (isVal(b, 0)) return a;
  if (isVal(a, 0)) return neg(b);
  if (b.k === 'neg') return add(a, b.a);
  return collect(a, b, -1) ?? { k: 'sub', a, b };
}

export function neg(a: Expr): Expr {
  if (isNum(a)) return num(-a.v);
  if (a.k === 'neg') return a.a;
  if (a.k === 'sub') return sub(a.b, a.a);
  return { k: 'neg', a };
}

export function mul(a: Expr, b: Expr): Expr {
  if (isNum(a) && isNum(b)) return num(a.v * b.v);
  if (isVal(a, 0) || isVal(b, 0)) return ZERO;
  if (isVal(a, 1)) return b;
  if (isVal(b, 1)) return a;
  if (isVal(a, -1)) return neg(b);
  if (isVal(b, -1)) return neg(a);
  if (a.k === 'neg') return neg(mul(a.a, b));
  if (b.k === 'neg') return neg(mul(a, b.a));
  if (isNum(a) && a.v < 0) return neg(mul(num(-a.v), b));
  if (isNum(b) && b.v < 0) return neg(mul(num(-b.v), a));
  // fractions absorb factors: a·(p/q) → (a·p)/q
  if (b.k === 'div') return div(mul(a, b.a), b.b);
  if (a.k === 'div') return div(mul(a.a, b), a.b);
  // keep numbers in front, and gather them: 2·(3·x) → 6x, x·3 → 3x
  if (isNum(b)) return mul(b, a);
  if (isNum(a) && b.k === 'mul' && isNum(b.a)) return mul(num(a.v * b.a.v), b.b);
  if (a.k === 'mul' && isNum(a.a)) return mul(a.a, mul(a.b, b));
  if (b.k === 'mul' && isNum(b.a)) return mul(b.a, mul(a, b.b));
  return product([...factors(a), ...factors(b)]);
}

function factors(e: Expr): Expr[] {
  return e.k === 'mul' ? [...factors(e.a), ...factors(e.b)] : [e];
}

/** Variables and their powers first (alphabetically), then constants, then everything else. */
function factorKey(e: Expr): string {
  const [base] = powParts(e);
  const group = base.k === 'var' ? 0 : base.k === 'const' ? 1 : 2;
  return `${group}${shape(e, 4)}`;
}

/** A cheap structural fingerprint, cut off at a fixed depth (so big trees cost no more than small ones). */
function shape(e: Expr, depth: number): string {
  switch (e.k) {
    case 'num':
      return String(e.v);
    case 'const':
    case 'var':
      return e.n;
    case 'neg':
      return depth ? `-(${shape(e.a, depth - 1)})` : '-';
    case 'fn':
      return depth ? `${e.f}(${shape(e.a, depth - 1)})` : e.f;
    default:
      return depth ? `${e.k}(${shape(e.a, depth - 1)},${shape(e.b, depth - 1)})` : e.k;
  }
}

/**
 * Multiply non-numeric factors in a canonical order, merging equal bases:
 * x·(x·eᵘ) → x²eᵘ, and y·x·eᵘ and x·y·eᵘ build the same tree, so like terms meet.
 */
function product(list: Expr[]): Expr {
  let c = 1;
  const merged: [Expr, Expr][] = [];
  for (const f of list) {
    if (isNum(f)) {
      c *= f.v;
      continue;
    }
    const [base, exp] = powParts(f);
    const same = merged.find((m) => equal(m[0], base));
    if (same) same[1] = add(same[1], exp);
    else merged.push([base, exp]);
  }
  const out: Expr[] = [];
  for (const [base, exp] of merged) {
    const f = pow(base, exp);
    // a merged power can fold to a number: x·x⁻¹ → 1
    if (isNum(f)) c *= f.v;
    else out.push(f);
  }
  if (c === 0) return ZERO;
  out.sort((p, q) => (factorKey(p) < factorKey(q) ? -1 : factorKey(p) > factorKey(q) ? 1 : 0));
  if (out.length === 0) return num(c);
  const rest = out.reduceRight((acc, f) => ({ k: 'mul', a: f, b: acc }));
  if (c === 1) return rest;
  if (c === -1) return neg(rest);
  return c < 0 ? neg({ k: 'mul', a: num(-c), b: rest }) : { k: 'mul', a: num(c), b: rest };
}

export function div(a: Expr, b: Expr): Expr {
  if (isVal(b, 1)) return a;
  if (isVal(a, 0)) return ZERO;
  if (isNum(a) && isNum(b) && Number.isInteger(a.v) && Number.isInteger(b.v) && b.v !== 0) {
    const g = gcd(Math.abs(a.v), Math.abs(b.v));
    const s = b.v < 0 ? -1 : 1;
    if (Math.abs(b.v) / g === 1) return num((s * a.v) / g);
    return { k: 'div', a: num((s * a.v) / g), b: num((s * b.v) / g) };
  }
  if (a.k === 'neg') return neg(div(a.a, b));
  if (b.k === 'neg') return neg(div(a, b.a));
  if (equal(a, b)) return ONE;
  if (a.k === 'div') return div(a.a, mul(a.b, b));
  {
    // 2x/(2√u) → x/√u
    const [ca, ra] = coefficient(a);
    const [cb, rb] = coefficient(b);
    if (Number.isInteger(ca) && Number.isInteger(cb) && cb !== 0 && (ca !== 1 || cb !== 1)) {
      const g = gcd(Math.abs(ca), Math.abs(cb));
      if (g > 1 && !(isNum(a) && isNum(b))) return div(mul(num(ca / g), ra), mul(num(cb / g), rb));
    }
  }
  const [ba, ea] = powParts(a);
  const [bb, eb] = powParts(b);
  if (equal(ba, bb) && !isNum(ba)) return pow(ba, sub(ea, eb));
  {
    // cancel common bases across the bar: c·u⁵·v/u⁸ → c·v/u³ (the quotient rule otherwise squares denominators forever)
    const top = factors(a);
    const bottom = factors(b);
    let changed = false;
    for (let i = 0; i < top.length; i++) {
      const [base, e1] = powParts(top[i]);
      if (isNum(base) || !isNum(e1)) continue;
      const j = bottom.findIndex((f) => {
        const [bb2, e2] = powParts(f);
        return isNum(e2) && equal(bb2, base);
      });
      if (j < 0) continue;
      const e2 = (powParts(bottom[j])[1] as { v: number }).v;
      const d = e1.v - e2;
      top[i] = d > 0 ? pow(base, num(d)) : ONE;
      bottom[j] = d < 0 ? pow(base, num(-d)) : ONE;
      changed = true;
    }
    if (changed) return div(product(top), product(bottom));
  }
  if (a.k === 'add' || a.k === 'sub') {
    // a power every term shares cancels too: (u³p + u²q)/u⁵ → (up + q)/u³
    const parts = terms(a);
    for (const f of factors(b)) {
      const [base, e2] = powParts(f);
      if (isNum(base) || !isNum(e2) || e2.v <= 0) continue;
      let common = e2.v;
      for (const [, t] of parts) {
        const hit = factors(t).find((g) => equal(powParts(g)[0], base));
        const e1 = hit ? powParts(hit)[1] : ZERO;
        common = isNum(e1) ? Math.min(common, Math.max(0, Math.floor(e1.v))) : 0;
        if (common === 0) break;
      }
      if (common > 0) {
        const unit = pow(base, num(common));
        const reduced = parts.reduce<Expr>((s, [c, t]) => add(s, mul(num(c), div(t, unit))), ZERO);
        return div(reduced, div(b, unit));
      }
    }
  }
  return { k: 'div', a, b };
}

export function pow(a: Expr, b: Expr): Expr {
  if (isVal(b, 0)) return ONE;
  if (isVal(b, 1)) return a;
  if (isVal(a, 1)) return ONE;
  if (isNum(a) && isNum(b) && Number.isInteger(b.v) && Math.abs(b.v) <= 8 && Number.isInteger(a.v)) {
    if (b.v > 0) return num(a.v ** b.v);
    return div(ONE, num(a.v ** -b.v));
  }
  // (x^m)^n = x^(mn) is only safe for whole n: (x²)^(1/2) is |x|, not x
  if (a.k === 'pow' && isNum(b) && Number.isInteger(b.v)) return pow(a.a, mul(a.b, b));
  return { k: 'pow', a, b };
}

export function fn(f: FnName, a: Expr): Expr {
  if (f === 'ln' && a.k === 'const' && a.n === 'e') return ONE;
  if (f === 'ln' && isVal(a, 1)) return ZERO;
  if (f === 'exp' && isVal(a, 0)) return ONE;
  if (f === 'ln' && a.k === 'fn' && a.f === 'exp') return a.a;
  if ((f === 'sin' || f === 'tan' || f === 'sinh' || f === 'tanh' || f === 'asin' || f === 'atan') && isVal(a, 0)) return ZERO;
  if ((f === 'cos' || f === 'cosh') && isVal(a, 0)) return ONE;
  return { k: 'fn', f, a };
}

function coefficient(e: Expr): [number, Expr] {
  if (e.k === 'num') return [e.v, ONE];
  if (e.k === 'mul' && e.a.k === 'num') return [e.a.v, e.b];
  return [1, e];
}

/** Split a sum into signed terms [coefficient, rest]. */
function terms(e: Expr, sign = 1, out: [number, Expr][] = []): [number, Expr][] {
  if (e.k === 'add') {
    terms(e.a, sign, out);
    terms(e.b, sign, out);
  } else if (e.k === 'sub') {
    terms(e.a, sign, out);
    terms(e.b, -sign, out);
  } else if (e.k === 'neg') terms(e.a, -sign, out);
  else {
    const [c, r] = coefficient(e);
    out.push([sign * c, r]);
  }
  return out;
}

/** Combine like terms: 1 + x² − 2x² → 1 − x². Returns null when nothing combines. */
function collect(a: Expr, b: Expr, sign: 1 | -1): Expr | null {
  const list = [...terms(a), ...terms(b, sign)];
  const merged: [number, Expr][] = [];
  let changed = false;
  for (const [c, r] of list) {
    const same = merged.find((m) => equal(m[1], r));
    if (same) {
      same[0] += c;
      changed = true;
    } else merged.push([c, r]);
  }
  if (!changed) return null;
  let out: Expr | null = null;
  for (const [c, r] of merged) {
    if (c === 0) continue;
    const t = isVal(r, 1) ? num(Math.abs(c)) : Math.abs(c) === 1 ? r : mul(num(Math.abs(c)), r);
    if (!out) out = c < 0 ? neg(t) : t;
    else out = c < 0 ? { k: 'sub', a: out, b: t } : { k: 'add', a: out, b: t };
  }
  return out ?? ZERO;
}

function powParts(e: Expr): [Expr, Expr] {
  if (e.k === 'pow') return [e.a, e.b];
  return [e, ONE];
}

function gcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return a || 1;
}

/** Structural equality. */
export function equal(a: Expr, b: Expr): boolean {
  if (a.k !== b.k) return false;
  switch (a.k) {
    case 'num':
      return a.v === (b as typeof a).v;
    case 'const':
    case 'var':
      return a.n === (b as typeof a).n;
    case 'neg':
      return equal(a.a, (b as typeof a).a);
    case 'fn':
      return a.f === (b as typeof a).f && equal(a.a, (b as typeof a).a);
    default: {
      const bb = b as { a: Expr; b: Expr };
      return equal(a.a, bb.a) && equal(a.b, bb.b);
    }
  }
}

/** Whether `e` mentions the variable `v` at all. */
export function dependsOn(e: Expr, v: string): boolean {
  switch (e.k) {
    case 'num':
    case 'const':
      return false;
    case 'var':
      return e.n === v;
    case 'neg':
    case 'fn':
      return dependsOn(e.a, v);
    default:
      return dependsOn(e.a, v) || dependsOn(e.b, v);
  }
}

/** Replace a variable by an expression everywhere. */
export function substitute(e: Expr, v: string, by: Expr): Expr {
  switch (e.k) {
    case 'num':
    case 'const':
      return e;
    case 'var':
      return e.n === v ? by : e;
    case 'neg':
      return neg(substitute(e.a, v, by));
    case 'fn':
      return fn(e.f, substitute(e.a, v, by));
    default:
      return rebuild(e.k, substitute(e.a, v, by), substitute(e.b, v, by));
  }
}

function rebuild(k: BinOp, a: Expr, b: Expr): Expr {
  switch (k) {
    case 'add':
      return add(a, b);
    case 'sub':
      return sub(a, b);
    case 'mul':
      return mul(a, b);
    case 'div':
      return div(a, b);
    case 'pow':
      return pow(a, b);
  }
}

/** Re-run the smart constructors over a whole tree. */
export function simplify(e: Expr): Expr {
  switch (e.k) {
    case 'num':
    case 'const':
    case 'var':
      return e;
    case 'neg':
      return neg(simplify(e.a));
    case 'fn':
      return fn(e.f, simplify(e.a));
    default:
      return rebuild(e.k, simplify(e.a), simplify(e.b));
  }
}

// ---------------------------------------------------------------- parsing

class ParseError extends Error {
  constructor(message: string, readonly at: number) {
    super(message);
  }
}

const FUNCTIONS: Record<string, FnName> = {
  sin: 'sin', cos: 'cos', tan: 'tan', sec: 'sec', csc: 'csc', cot: 'cot',
  asin: 'asin', acos: 'acos', atan: 'atan',
  arcsin: 'asin', arccos: 'acos', arctan: 'atan',
  sinh: 'sinh', cosh: 'cosh', tanh: 'tanh',
  exp: 'exp', ln: 'ln', log: 'ln', log10: 'log10',
  sqrt: 'sqrt', cbrt: 'cbrt', abs: 'abs', sign: 'sign', sgn: 'sign',
};

/** Extra names of the complex dialect, where i is also the imaginary unit. */
const COMPLEX_FUNCTIONS: Record<string, FnName> = {
  conj: 'conj', Re: 'Re', re: 'Re', Im: 'Im', im: 'Im', arg: 'arg', gamma: 'gamma', Gamma: 'gamma', 'Γ': 'gamma', psi: 'psi',
  Log: 'ln',
};

const GREEK: Record<string, string> = { theta: 'θ', phi: 'φ', rho: 'ρ', alpha: 'α', beta: 'β', tau: 'τ' };

type Token =
  | { t: 'num'; v: number; at: number }
  | { t: 'id'; v: string; at: number }
  | { t: 'op'; v: string; at: number };

function tokenize(src: string, vars: readonly string[], functions: Record<string, FnName>, complex: boolean): Token[] {
  const out: Token[] = [];
  const names = [
    ...Object.keys(functions),
    ...Object.keys(GREEK),
    'pi', 'π', 'e',
    ...(complex ? ['i'] : []),
    ...vars,
  ].sort((a, b) => b.length - a.length);
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(c)) {
      const m = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(src.slice(i));
      if (!m) throw new ParseError(`Unexpected “${c}”`, i);
      out.push({ t: 'num', v: parseFloat(m[0]), at: i });
      i += m[0].length;
      continue;
    }
    if (/[A-Za-zθφρπατβα]/.test(c) || (complex && c === 'Γ')) {
      // A run of letters is split greedily into known names: "xsinx" → x sin x.
      const m = (complex ? /^[A-Za-z0-9θφρπατβαΓ]+/ : /^[A-Za-z0-9θφρπατβα]+/).exec(src.slice(i))!;
      let run = m[0];
      let at = i;
      while (run.length) {
        const name = names.find((n) => run.startsWith(n));
        if (!name) throw new ParseError(`Unknown name “${run.match(/^[A-Za-zθφρπατβαΓ]+/)?.[0] ?? run}”`, at);
        out.push({ t: 'id', v: name, at });
        run = run.slice(name.length);
        at += name.length;
        // digits stuck on the end ("x2") are a number
        const d = /^\d+(\.\d*)?/.exec(run);
        if (d) {
          out.push({ t: 'num', v: parseFloat(d[0]), at });
          run = run.slice(d[0].length);
          at += d[0].length;
        }
      }
      i += m[0].length;
      continue;
    }
    if (src.startsWith('**', i)) {
      out.push({ t: 'op', v: '^', at: i });
      i += 2;
      continue;
    }
    if ('+-*/^()·×−,|'.includes(c)) {
      const v = c === '·' || c === '×' ? '*' : c === '−' ? '-' : c;
      out.push({ t: 'op', v, at: i });
      i++;
      continue;
    }
    if ('²³'.includes(c)) {
      out.push({ t: 'op', v: '^', at: i });
      out.push({ t: 'num', v: c === '²' ? 2 : 3, at: i });
      i++;
      continue;
    }
    throw new ParseError(`Unexpected “${c}”`, i);
  }
  return out;
}

/**
 * Parse a formula. `vars` lists the variable names allowed (default just x);
 * anything else is reported as an error with its position. `complex` adds the
 * imaginary unit i and conj, Re, Im, arg and gamma.
 */
export function parse(src: string, vars: readonly string[] = ['x'], { complex = false }: { complex?: boolean } = {}): Expr {
  const functions = complex ? { ...FUNCTIONS, ...COMPLEX_FUNCTIONS } : FUNCTIONS;
  const toks = tokenize(src, vars, functions, complex);
  let p = 0;
  let absDepth = 0;
  const peek = () => toks[p];
  const isOp = (v: string) => peek()?.t === 'op' && peek()!.v === v;
  const expect = (v: string) => {
    if (!isOp(v)) throw new ParseError(`Expected “${v}”`, peek()?.at ?? src.length);
    p++;
  };

  // sum := term (('+'|'-') term)*
  function sum(): Expr {
    let left = term();
    while (isOp('+') || isOp('-')) {
      const op = toks[p++].v;
      const right = term();
      left = op === '+' ? { k: 'add', a: left, b: right } : { k: 'sub', a: left, b: right };
    }
    return left;
  }

  // term := unary (('*'|'/'|juxtaposition) unary)*
  function term(): Expr {
    let left = unary();
    for (;;) {
      if (isOp('*') || isOp('/')) {
        const op = toks[p++].v;
        const right = unary();
        left = op === '*' ? { k: 'mul', a: left, b: right } : { k: 'div', a: left, b: right };
      } else if (startsAtom()) {
        left = { k: 'mul', a: left, b: power() };
      } else return left;
    }
  }

  function startsAtom(): boolean {
    const t = peek();
    if (!t) return false;
    return t.t === 'num' || t.t === 'id' || (t.t === 'op' && (t.v === '(' || (t.v === '|' && absDepth === 0)));
  }

  // unary := '-' unary | '+' unary | power
  function unary(): Expr {
    if (isOp('-')) {
      p++;
      return { k: 'neg', a: unary() };
    }
    if (isOp('+')) {
      p++;
      return unary();
    }
    return power();
  }

  // power := atom ('^' unary)?   (right-associative; -x^2 = -(x^2))
  function power(): Expr {
    const base = atom();
    if (isOp('^')) {
      p++;
      return { k: 'pow', a: base, b: unary() };
    }
    return base;
  }

  function atom(): Expr {
    const t = peek();
    if (!t) throw new ParseError('Unexpected end of formula', src.length);
    if (t.t === 'num') {
      p++;
      return num(t.v);
    }
    if (t.t === 'op' && t.v === '(') {
      p++;
      const e = sum();
      expect(')');
      return e;
    }
    if (t.t === 'op' && t.v === '|') {
      p++;
      absDepth++;
      const e = sum();
      absDepth--;
      expect('|');
      return { k: 'fn', f: 'abs', a: e };
    }
    if (t.t === 'id') {
      p++;
      if (t.v === 'pi' || t.v === 'π') return PI;
      if (Object.hasOwn(functions, t.v)) {
        const f = functions[t.v];
        // sin^2(x) means (sin x)^2
        if (isOp('^')) {
          p++;
          const exponent = atom();
          const arg = fnArgument();
          return { k: 'pow', a: { k: 'fn', f, a: arg }, b: exponent };
        }
        return { k: 'fn', f, a: fnArgument() };
      }
      if (t.v in GREEK) {
        const g = GREEK[t.v];
        if (vars.includes(g) || vars.includes(t.v)) return variable(vars.includes(g) ? g : t.v);
        throw new ParseError(`“${t.v}” is not a variable here`, t.at);
      }
      if (vars.includes(t.v)) return variable(t.v);
      if (t.v === 'e') return E;
      if (complex && t.v === 'i') return IMAGINARY;
      throw new ParseError(`Unknown name “${t.v}”`, t.at);
    }
    throw new ParseError(`Unexpected “${t.v}”`, t.at);
  }

  // sin(x), or sin x / sin 2x (binds a power-level operand and any juxtaposed factors)
  function fnArgument(): Expr {
    if (isOp('(')) {
      p++;
      const e = sum();
      expect(')');
      return e;
    }
    if (!startsAtom()) throw new ParseError('Expected an argument', peek()?.at ?? src.length);
    let e = power();
    while (peek() && (peek()!.t === 'num' || (peek()!.t === 'id' && !Object.hasOwn(functions, peek()!.v as string)))) {
      e = { k: 'mul', a: e, b: power() };
    }
    return e;
  }

  if (!toks.length) throw new ParseError('Type a formula', 0);
  const e = sum();
  if (p < toks.length) throw new ParseError(`Unexpected “${toks[p].v}”`, toks[p].at);
  return e;
}

/** Parse, returning `null` and an error message instead of throwing. */
export function tryParse(
  src: string,
  vars: readonly string[] = ['x']
): { expr: Expr; error: null } | { expr: null; error: string } {
  try {
    return { expr: parse(src, vars), error: null };
  } catch (err) {
    return { expr: null, error: err instanceof Error ? err.message : String(err) };
  }
}

// ---------------------------------------------------------------- evaluation

const FN_IMPL: Record<FnName, (x: number) => number> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  sec: (x) => 1 / Math.cos(x),
  csc: (x) => 1 / Math.sin(x),
  cot: (x) => 1 / Math.tan(x),
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  exp: Math.exp,
  ln: Math.log,
  log10: Math.log10,
  sqrt: Math.sqrt,
  cbrt: Math.cbrt,
  abs: Math.abs,
  sign: Math.sign,
  conj: (x) => x,
  Re: (x) => x,
  Im: () => 0,
  arg: (x) => (x < 0 ? Math.PI : 0),
  // evaluated by lib/complex; the calculus parser never produces them
  gamma: () => NaN,
  psi: () => NaN,
};

/** Odd roots of negatives are real: (−8)^(1/3) = −2. */
function realPow(a: number, b: number): number {
  if (a < 0 && !Number.isInteger(b)) {
    // b = p/q with q odd → real root
    for (let q = 3; q <= 15; q += 2) {
      const pq = b * q;
      if (Math.abs(pq - Math.round(pq)) < 1e-9) {
        const r = Math.pow(-a, b);
        return Math.round(pq) % 2 === 0 ? r : -r;
      }
    }
  }
  return Math.pow(a, b);
}

type Compiled = (env: Float64Array) => number;

function compileNode(e: Expr, slots: Record<string, number>): Compiled {
  switch (e.k) {
    case 'num': {
      const v = e.v;
      return () => v;
    }
    case 'const': {
      const v = e.n === 'π' ? Math.PI : e.n === 'e' ? Math.E : NaN;
      return () => v;
    }
    case 'var': {
      const i = slots[e.n];
      if (i === undefined) throw new Error(`Unbound variable ${e.n}`);
      return (env) => env[i];
    }
    case 'neg': {
      const a = compileNode(e.a, slots);
      return (env) => -a(env);
    }
    case 'fn': {
      const a = compileNode(e.a, slots);
      const f = FN_IMPL[e.f];
      return (env) => f(a(env));
    }
    case 'add': {
      const a = compileNode(e.a, slots);
      const b = compileNode(e.b, slots);
      return (env) => a(env) + b(env);
    }
    case 'sub': {
      const a = compileNode(e.a, slots);
      const b = compileNode(e.b, slots);
      return (env) => a(env) - b(env);
    }
    case 'mul': {
      const a = compileNode(e.a, slots);
      const b = compileNode(e.b, slots);
      return (env) => a(env) * b(env);
    }
    case 'div': {
      const a = compileNode(e.a, slots);
      const b = compileNode(e.b, slots);
      return (env) => a(env) / b(env);
    }
    case 'pow': {
      const a = compileNode(e.a, slots);
      if (e.b.k === 'num' && e.b.v === 2) return (env) => {
        const x = a(env);
        return x * x;
      };
      const b = compileNode(e.b, slots);
      return (env) => realPow(a(env), b(env));
    }
  }
}

/** Compile to a function of one variable. */
export function compile1(e: Expr, v = 'x'): (x: number) => number {
  const f = compileNode(e, { [v]: 0 });
  const env = new Float64Array(1);
  return (x) => {
    env[0] = x;
    return f(env);
  };
}

/** Compile to a function of two variables. */
export function compile2(e: Expr, v1 = 'x', v2 = 'y'): (x: number, y: number) => number {
  const f = compileNode(e, { [v1]: 0, [v2]: 1 });
  const env = new Float64Array(2);
  return (x, y) => {
    env[0] = x;
    env[1] = y;
    return f(env);
  };
}

/** Compile to a function of three variables. */
export function compile3(e: Expr, v1 = 'x', v2 = 'y', v3 = 'z'): (x: number, y: number, z: number) => number {
  const f = compileNode(e, { [v1]: 0, [v2]: 1, [v3]: 2 });
  const env = new Float64Array(3);
  return (x, y, z) => {
    env[0] = x;
    env[1] = y;
    env[2] = z;
    return f(env);
  };
}

/** Evaluate once with named values. */
export function evaluate(e: Expr, values: Record<string, number>): number {
  const names = Object.keys(values);
  const slots: Record<string, number> = {};
  names.forEach((n, i) => (slots[n] = i));
  return compileNode(e, slots)(Float64Array.from(names.map((n) => values[n])));
}

// ---------------------------------------------------------------- differentiation

/** The derivative of `e` with respect to `v`, simplified as it is built. */
export function diff(e: Expr, v = 'x'): Expr {
  if (!dependsOn(e, v)) return ZERO;
  switch (e.k) {
    case 'num':
    case 'const':
      return ZERO;
    case 'var':
      return e.n === v ? ONE : ZERO;
    case 'neg':
      return neg(diff(e.a, v));
    case 'add':
      return add(diff(e.a, v), diff(e.b, v));
    case 'sub':
      return sub(diff(e.a, v), diff(e.b, v));
    case 'mul': {
      if (!dependsOn(e.a, v)) return mul(e.a, diff(e.b, v));
      if (!dependsOn(e.b, v)) return mul(diff(e.a, v), e.b);
      return add(mul(diff(e.a, v), e.b), mul(e.a, diff(e.b, v)));
    }
    case 'div': {
      if (!dependsOn(e.b, v)) return div(diff(e.a, v), e.b);
      if (!dependsOn(e.a, v)) return neg(div(mul(e.a, diff(e.b, v)), pow(e.b, TWO)));
      return div(sub(mul(diff(e.a, v), e.b), mul(e.a, diff(e.b, v))), pow(e.b, TWO));
    }
    case 'pow': {
      const { a: base, b: exponent } = e;
      if (!dependsOn(exponent, v)) {
        // power rule with the chain rule
        return mul(mul(exponent, pow(base, sub(exponent, ONE))), diff(base, v));
      }
      if (!dependsOn(base, v)) {
        // a^u → a^u · ln a · u'
        const lnA = base.k === 'const' && base.n === 'e' ? ONE : fn('ln', base);
        return mul(mul(e, lnA), diff(exponent, v));
      }
      // u^w = e^(w ln u)
      return mul(e, diff(mul(exponent, fn('ln', base)), v));
    }
    case 'fn': {
      const u = e.a;
      const du = diff(u, v);
      return mul(fnDerivative(e.f, u), du);
    }
  }
}

/** d/du f(u), as an expression in u. */
export function fnDerivative(f: FnName, u: Expr): Expr {
  switch (f) {
    case 'sin':
      return fn('cos', u);
    case 'cos':
      return neg(fn('sin', u));
    case 'tan':
      return pow(fn('sec', u), TWO);
    case 'sec':
      return mul(fn('sec', u), fn('tan', u));
    case 'csc':
      return neg(mul(fn('csc', u), fn('cot', u)));
    case 'cot':
      return neg(pow(fn('csc', u), TWO));
    case 'asin':
      return div(ONE, fn('sqrt', sub(ONE, pow(u, TWO))));
    case 'acos':
      return neg(div(ONE, fn('sqrt', sub(ONE, pow(u, TWO)))));
    case 'atan':
      return div(ONE, add(ONE, pow(u, TWO)));
    case 'sinh':
      return fn('cosh', u);
    case 'cosh':
      return fn('sinh', u);
    case 'tanh':
      return sub(ONE, pow(fn('tanh', u), TWO));
    case 'exp':
      return fn('exp', u);
    case 'ln':
      return div(ONE, u);
    case 'log10':
      return div(ONE, mul(u, fn('ln', num(10))));
    case 'sqrt':
      return div(ONE, mul(TWO, fn('sqrt', u)));
    case 'cbrt':
      return div(ONE, mul(num(3), pow(fn('cbrt', u), TWO)));
    case 'abs':
      return fn('sign', u);
    case 'sign':
    case 'arg':
    case 'Im':
      return ZERO;
    case 'conj':
    case 'Re':
      return ONE;
    case 'gamma':
      return mul(fn('gamma', u), fn('psi', u));
    case 'psi':
      throw new Error('The derivative of the digamma function is not supported');
  }
}

/** The n-th derivative. */
export function nthDiff(e: Expr, n: number, v = 'x'): Expr {
  let d = e;
  for (let i = 0; i < n; i++) d = diff(d, v);
  return d;
}

// ---------------------------------------------------------------- printing

function flattenProduct(e: Expr): Expr[] {
  return e.k === 'mul' ? [...flattenProduct(e.a), ...flattenProduct(e.b)] : [e];
}

const PREC: Record<Expr['k'], number> = {
  add: 1, sub: 1, neg: 2, mul: 3, div: 3, pow: 5, fn: 6, num: 7, const: 7, var: 7,
};

const SUPERSCRIPT: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻',
};

/** Format a number for display: integers plainly, others to a few significant figures. */
export function formatNumber(v: number, digits = 4): string {
  if (Number.isInteger(v)) return String(v);
  if (!Number.isFinite(v)) return v > 0 ? '∞' : v < 0 ? '−∞' : 'undefined';
  const s = Number(v.toPrecision(digits)).toString();
  return s;
}

function wrap(s: string, inner: Expr, outerPrec: number, strict = false): string {
  const p = PREC[inner.k];
  const negNum = inner.k === 'num' && inner.v < 0;
  return p < outerPrec || (strict && p === outerPrec) || negNum ? `(${s})` : s;
}

/** A readable rendering: "3x² − 2cos(x)", "e^(−x²)", "(x + 1)/(x − 1)". */
export function toText(e: Expr): string {
  switch (e.k) {
    case 'num':
      return formatNumber(e.v).replace('-', '−');
    case 'const':
      return e.n;
    case 'var':
      return e.n;
    case 'neg':
      return `−${wrap(toText(e.a), e.a, PREC.mul)}`;
    case 'add':
      return `${toText(e.a)} + ${wrap(toText(e.b), e.b, PREC.add)}`;
    case 'sub':
      return `${toText(e.a)} − ${wrap(toText(e.b), e.b, PREC.add, true)}`;
    case 'mul': {
      // 2xy, 3x sin(x), x²(x + 1); a dot only before a number
      const rank = (f: Expr) =>
        f.k === 'num' ? 0 : f.k === 'const' || f.k === 'var' || (f.k === 'pow' && f.a.k === 'var') ? 1 : 2;
      const factors = flattenProduct(e).sort((p, q) => rank(p) - rank(q));
      let out = '';
      factors.forEach((factor, i) => {
        const text = factor.k === 'add' || factor.k === 'sub' || factor.k === 'neg' || factor.k === 'div' ||
          (factor.k === 'num' && (i > 0 || factor.v < 0))
          ? `(${toText(factor)})`
          : toText(factor);
        if (i === 0) out = text;
        else if (factor.k === 'num' || /^[0-9]/.test(text)) out += `·${text}`;
        // x^y followed by y would read as x^yy: a bare exponent needs a dot after it
        else if (/\^[^\s()]+$/.test(out)) out += `·${text}`;
        else if (rank(factor) === 2 && !text.startsWith('(') && !text.startsWith('|') && i > 0 && rank(factors[i - 1]) !== 0) out += ` ${text}`;
        else out += text;
      });
      return out;
    }
    case 'div': {
      const a = wrap(toText(e.a), e.a, PREC.mul);
      const b = wrap(toText(e.b), e.b, PREC.pow);
      return `${a}/${b}`;
    }
    case 'pow': {
      if (e.a.k === 'const' && e.a.n === 'e') return `e^${e.b.k === 'num' || e.b.k === 'var' ? toText(e.b) : `(${toText(e.b)})`}`;
      // sin²(x)
      if (e.a.k === 'fn' && !['abs', 'sqrt', 'cbrt', 'exp'].includes(e.a.f) && e.b.k === 'num' && Number.isInteger(e.b.v) && e.b.v > 1 && e.b.v < 10) {
        const name = e.a.f === 'log10' ? 'log₁₀' : e.a.f;
        return `${name}${SUPERSCRIPT[String(e.b.v)]}(${toText(e.a.a)})`;
      }
      const base = wrap(toText(e.a), e.a, PREC.fn, true);
      if (e.b.k === 'num' && Number.isInteger(e.b.v) && Math.abs(e.b.v) < 100) {
        return base + String(e.b.v).split('').map((c) => SUPERSCRIPT[c]).join('');
      }
      if (e.b.k === 'neg' && e.b.a.k === 'num' && Number.isInteger(e.b.a.v)) {
        return base + '⁻' + String(e.b.a.v).split('').map((c) => SUPERSCRIPT[c]).join('');
      }
      const ex = toText(e.b);
      return `${base}^${e.b.k === 'var' || e.b.k === 'num' || e.b.k === 'const' ? ex : `(${ex})`}`;
    }
    case 'fn': {
      const name = e.f === 'gamma' ? 'Γ' : e.f === 'psi' ? 'ψ' : e.f === 'sqrt' ? '√' : e.f === 'cbrt' ? '∛' : e.f === 'log10' ? 'log₁₀' : e.f;
      if (e.f === 'abs') return `|${toText(e.a)}|`;
      if (e.f === 'exp') return `e^${e.a.k === 'var' ? toText(e.a) : `(${toText(e.a)})`}`;
      return `${name}(${toText(e.a)})`;
    }
  }
}
