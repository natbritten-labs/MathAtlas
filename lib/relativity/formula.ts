/**
 * Real formulas typed by the reader, evaluated together with their exact first and second
 * derivatives (forward-mode automatic differentiation). No symbolic algebra and no finite differences.
 */

/** A number carrying its gradient and Hessian with respect to n coordinates. */
export interface Jet {
  v: number;
  g: Float64Array;
  /** Row-major n × n. */
  h: Float64Array;
}
const constant = (v: number, n: number): Jet => ({ v, g: new Float64Array(n), h: new Float64Array(n * n) });

function combine(a: Jet, b: Jet, v: number, fa: number, fb: number, faa: number, fab: number, fbb: number): Jet {
  const n = a.g.length;
  const out = constant(v, n);
  for (let i = 0; i < n; i++) {
    out.g[i] = fa * a.g[i] + fb * b.g[i];
    for (let j = 0; j < n; j++) {
      out.h[i * n + j] = fa * a.h[i * n + j] + fb * b.h[i * n + j] + faa * a.g[i] * a.g[j] + fab * (a.g[i] * b.g[j] + b.g[i] * a.g[j]) + fbb * b.g[i] * b.g[j];
    }
  }
  return out;
}
function chain(a: Jet, v: number, d: number, dd: number): Jet {
  const n = a.g.length;
  const out = constant(v, n);
  for (let i = 0; i < n; i++) {
    out.g[i] = d * a.g[i];
    for (let j = 0; j < n; j++) out.h[i * n + j] = d * a.h[i * n + j] + dd * a.g[i] * a.g[j];
  }
  return out;
}

const UNARY: Record<string, (x: number) => [number, number, number]> = {
  sin: (x) => [Math.sin(x), Math.cos(x), -Math.sin(x)],
  cos: (x) => [Math.cos(x), -Math.sin(x), -Math.cos(x)],
  tan: (x) => {
    const t = Math.tan(x);
    return [t, 1 + t * t, 2 * t * (1 + t * t)];
  },
  exp: (x) => [Math.exp(x), Math.exp(x), Math.exp(x)],
  ln: (x) => [Math.log(x), 1 / x, -1 / (x * x)],
  log: (x) => [Math.log(x), 1 / x, -1 / (x * x)],
  sqrt: (x) => [Math.sqrt(x), 0.5 / Math.sqrt(x), -0.25 / (x * Math.sqrt(x))],
  sinh: (x) => [Math.sinh(x), Math.cosh(x), Math.sinh(x)],
  cosh: (x) => [Math.cosh(x), Math.sinh(x), Math.cosh(x)],
  tanh: (x) => {
    const t = Math.tanh(x);
    return [t, 1 - t * t, -2 * t * (1 - t * t)];
  },
};

type Node =
  | { k: 'num'; v: number }
  | { k: 'var'; i: number }
  | { k: 'par'; name: string }
  | { k: 'neg'; a: Node }
  | { k: 'fn'; f: string; a: Node }
  | { k: 'op'; o: '+' | '-' | '*' | '/' | '^'; a: Node; b: Node };

export interface Formula {
  jet(at: readonly number[], params: Readonly<Record<string, number>>): Jet;
  /** Whether coordinate i appears anywhere in the formula. */
  uses(i: number): boolean;
}

const MAX_LENGTH = 200;

/** Parse a formula in the named coordinates and parameters. Throws an Error with a readable message. */
export function parseFormula(source: string, coords: readonly string[], params: readonly string[] = []): Formula {
  const text = source
    .replaceAll('²', '^2')
    .replaceAll('−', '-')
    .replaceAll('·', '*')
    .replaceAll('θ', 'theta')
    .replaceAll('φ', 'phi');
  if (!text.trim()) throw new Error('The formula is empty.');
  if (text.length > MAX_LENGTH) throw new Error(`Please keep formulas under ${MAX_LENGTH} characters.`);
  const tokens = text.match(/\d+\.?\d*(?:e[+-]?\d+)?|\.\d+|[A-Za-z_][A-Za-z_0-9]*|[-+*/^()]|\S/g) ?? [];
  let p = 0;
  const peek = () => tokens[p];
  const known = () => [...coords, ...params].join(', ');
  const starts = (t: string | undefined) => t !== undefined && (t === '(' || /^[\d.A-Za-z_]/.test(t));

  function sum(): Node {
    let a = product();
    while (peek() === '+' || peek() === '-') {
      const o = tokens[p++] as '+' | '-';
      a = { k: 'op', o, a, b: product() };
    }
    return a;
  }
  function product(): Node {
    let a = signed();
    for (;;) {
      if (peek() === '*' || peek() === '/') {
        const o = tokens[p++] as '*' | '/';
        a = { k: 'op', o, a, b: signed() };
      } else if (starts(peek())) a = { k: 'op', o: '*', a, b: power() };
      else return a;
    }
  }
  function signed(): Node {
    if (peek() === '-') {
      p++;
      return { k: 'neg', a: signed() };
    }
    if (peek() === '+') p++;
    return power();
  }
  function power(): Node {
    const a = atom();
    if (peek() !== '^') return a;
    p++;
    return { k: 'op', o: '^', a, b: signed() };
  }
  function atom(): Node {
    const t = tokens[p++];
    if (t === undefined) throw new Error('The formula stops too early.');
    if (t === '(') {
      const a = sum();
      if (tokens[p++] !== ')') throw new Error('A bracket is not closed.');
      return a;
    }
    if (/^[\d.]/.test(t)) return { k: 'num', v: Number(t) };
    const i = coords.indexOf(t);
    if (i >= 0) return { k: 'var', i };
    if (params.includes(t)) return { k: 'par', name: t };
    if (t === 'pi') return { k: 'num', v: Math.PI };
    if (Object.hasOwn(UNARY, t)) {
      // sin^2(x) reads as (sin x)^2.
      let exponent: Node | null = null;
      if (peek() === '^') {
        p++;
        exponent = atom();
      }
      if (peek() !== '(') throw new Error(`Write ${t} with brackets: ${t}(…).`);
      const a: Node = { k: 'fn', f: t, a: atom() };
      return exponent ? { k: 'op', o: '^', a, b: exponent } : a;
    }
    if (/^[A-Za-z_]/.test(t)) throw new Error(`“${t}” is not known here. Use ${known()}, numbers, and sin, cos, tan, exp, ln, sqrt, sinh, cosh, tanh.`);
    throw new Error(`“${t}” was not expected.`);
  }
  const root = sum();
  if (p < tokens.length) throw new Error(`“${tokens[p]}” was not expected.`);

  const used = new Set<number>();
  const visit = (n: Node) => {
    if (n.k === 'var') used.add(n.i);
    if ('a' in n) visit(n.a);
    if ('b' in n) visit(n.b);
  };
  visit(root);

  const n = coords.length;
  function run(node: Node, at: readonly number[], values: Readonly<Record<string, number>>): Jet {
    switch (node.k) {
      case 'num':
        return constant(node.v, n);
      case 'par':
        return constant(values[node.name] ?? NaN, n);
      case 'var': {
        const j = constant(at[node.i], n);
        j.g[node.i] = 1;
        return j;
      }
      case 'neg':
        return negate(run(node.a, at, values));
      case 'fn': {
        const a = run(node.a, at, values);
        const [v, d, dd] = UNARY[node.f](a.v);
        return chain(a, v, d, dd);
      }
      case 'op': {
        const a = run(node.a, at, values);
        const b = run(node.b, at, values);
        const x = a.v;
        const y = b.v;
        if (node.o === '+') return combine(a, b, x + y, 1, 1, 0, 0, 0);
        if (node.o === '-') return combine(a, b, x - y, 1, -1, 0, 0, 0);
        if (node.o === '*') return combine(a, b, x * y, y, x, 0, 1, 0);
        if (node.o === '/') return combine(a, b, x / y, 1 / y, -x / (y * y), 0, -1 / (y * y), (2 * x) / (y * y * y));
        if (b.g.every((q) => q === 0)) {
          const d = y === 0 ? 0 : y * x ** (y - 1);
          const dd = y === 0 || y === 1 ? 0 : y * (y - 1) * x ** (y - 2);
          return chain(a, x ** y, d, dd);
        }
        // x^y with a varying exponent: exp(y ln x).
        const l = chain(a, Math.log(x), 1 / x, -1 / (x * x));
        const q = combine(l, b, l.v * y, y, l.v, 0, 1, 0);
        const e = Math.exp(q.v);
        return chain(q, e, e, e);
      }
    }
  }
  return { jet: (at, values) => run(root, at, values), uses: (i) => used.has(i) };
}
const negate = (a: Jet) => chain(a, -a.v, -1, 0);
