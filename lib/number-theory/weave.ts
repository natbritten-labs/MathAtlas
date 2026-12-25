/** Expressions in x and y with whole numbers, worked out on a clock. */

type Node = { kind: 'n'; v: number } | { kind: 'x' | 'y' } | { kind: '+' | '-' | '*'; a: Node; b: Node } | { kind: '^'; a: Node; e: number } | { kind: '/' | '**'; a: Node; b: Node };
export interface Expression { node: Node; usesY: boolean }

/**
 * Reads "x^2 + y^2", "x*y + 3", "x(x+1)", "2x² − 5y²". With `free`, division and any exponent are allowed
 * too; such an expression has an ordinary value but none on a clock.
 */
export function parseExpression(text: string, names = 'xy', free = false): Expression | { error: string } {
  const s = text.toLowerCase().replace(/\s/g, '').replace(/[−–]/g, '-').replace(/[·×]/g, '*').replace(/²/g, '^2').replace(/³/g, '^3').replace(/⁴/g, '^4');
  let at = 0;
  let depth = 0;
  let usesY = false;
  const fail = (m: string): never => { throw new Error(m); };
  const number = (): number => {
    const m = /^\d+/.exec(s.slice(at));
    if (!m) return fail('I expected a whole number there');
    at += m[0].length;
    return m[0].length > 6 ? fail('keep the numbers below a million') : Number(m[0]);
  };
  const atom = (): Node => {
    const c = s[at];
    if (c === '(') {
      if (++depth > 12) fail('that has too many brackets');
      at++;
      const v = sum();
      if (s[at] !== ')') fail('a bracket is not closed');
      at++;
      depth--;
      return v;
    }
    if (c && names.includes(c)) {
      at++;
      usesY ||= c === names[1];
      return { kind: c === names[0] ? 'x' : 'y' };
    }
    if (c >= '0' && c <= '9') return { kind: 'n', v: number() };
    return fail(`use ${names[0]}, ${names[1]}, whole numbers, + − * ${free ? '/ ' : ''}^ and brackets`);
  };
  const power = (): Node => {
    const a = atom();
    if (s[at] !== '^') return a;
    at++;
    if (free) return { kind: '**', a, b: atom() };
    const e = number();
    return e > 60 ? fail('keep powers to 60 or less') : { kind: '^', a, e };
  };
  const product = (): Node => {
    let a = power();
    while (at < s.length && ('*('.includes(s[at]) || (free && s[at] === '/') || names.includes(s[at]) || /\d/.test(s[at]))) {
      const kind = s[at] === '/' ? '/' : '*';
      if ('*/'.includes(s[at])) at++;
      a = { kind, a, b: power() };
    }
    return a;
  };
  const sum = (): Node => {
    let a: Node = s[at] === '-' ? (at++, { kind: '-', a: { kind: 'n', v: 0 }, b: product() }) : product();
    while (s[at] === '+' || s[at] === '-') {
      const kind = s[at++] as '+' | '-';
      a = { kind, a, b: product() };
    }
    return a;
  };
  if (!s) return { error: 'type an expression such as x^2 + y^2' };
  try {
    const node = sum();
    if (at < s.length) fail('I could not read all of that');
    return { node, usesY };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

/** The value modulo m, in 0..m−1. m up to about 90 million. */
export function valueMod(node: Node, x: number, y: number, m: number): number {
  switch (node.kind) {
    case 'n': return node.v % m;
    case 'x': return ((x % m) + m) % m;
    case 'y': return ((y % m) + m) % m;
    case '+': return (valueMod(node.a, x, y, m) + valueMod(node.b, x, y, m)) % m;
    case '-': return (valueMod(node.a, x, y, m) - valueMod(node.b, x, y, m) + m) % m;
    case '*': return (valueMod(node.a, x, y, m) * valueMod(node.b, x, y, m)) % m;
    case '^': {
      const b = valueMod(node.a, x, y, m);
      let r = 1 % m;
      for (let i = 0; i < node.e; i++) r = (r * b) % m;
      return r;
    }
    case '/':
    case '**': return NaN;
  }
}

/** The ordinary value, which may be a large double. */
export function valueOf(node: Node, x: number, y: number): number {
  switch (node.kind) {
    case 'n': return node.v;
    case 'x': return x;
    case 'y': return y;
    case '+': return valueOf(node.a, x, y) + valueOf(node.b, x, y);
    case '-': return valueOf(node.a, x, y) - valueOf(node.b, x, y);
    case '*': return valueOf(node.a, x, y) * valueOf(node.b, x, y);
    case '^': return valueOf(node.a, x, y) ** node.e;
    case '/': return valueOf(node.a, x, y) / valueOf(node.b, x, y);
    case '**': return valueOf(node.a, x, y) ** valueOf(node.b, x, y);
  }
}

/** How often each residue mod m is a value of the expression. */
export function residueCounts({ node, usesY }: Expression, m: number): number[] {
  const out = new Array<number>(m).fill(0);
  for (let x = 0; x < m; x++) for (let y = 0; y < (usesY ? m : 1); y++) out[valueMod(node, x, y, m)]++;
  return out;
}

/** The three primes below 90 million, whose clocks tell small values from large ones that a double would round. */
const CHECKS = [89_999_999, 89_999_983, 89_999_981];

/** No step of the working is larger than this when x and y are at most `reach` in size. */
function largest(node: Node, reach: number): number {
  switch (node.kind) {
    case 'n': return node.v;
    case 'x':
    case 'y': return reach;
    case '*': return largest(node.a, reach) * largest(node.b, reach);
    case '^': return largest(node.a, reach) ** node.e;
    case '+':
    case '-': return largest(node.a, reach) + largest(node.b, reach);
    case '/':
    case '**': return Infinity;
  }
}

/** The value if it lies in 0..limit, otherwise −1, exact however large the steps on the way. */
function smallValue(node: Node, x: number, y: number, limit: number): number {
  // A value that small leaves itself as the remainder on every clock. A larger one would have to do so by chance, three times.
  const r = valueMod(node, x, y, CHECKS[0]);
  return r <= limit && CHECKS.every((m) => valueMod(node, x, y, m) === r) ? r : -1;
}

/** Which numbers 0..limit are values of the expression for whole x and y from −reach to reach. */
export function valuesUpTo({ node, usesY }: Expression, limit: number, reach: number): Map<number, [number, number]> {
  const out = new Map<number, [number, number]>();
  const exact = largest(node, reach) <= Number.MAX_SAFE_INTEGER;
  for (let x = 0; x <= reach; x++) for (const sx of x ? [x, -x] : [0]) for (let y = 0; y <= (usesY ? reach : 0); y++) for (const sy of y ? [y, -y] : [0]) {
    const v = exact ? valueOf(node, sx, sy) : smallValue(node, sx, sy, limit);
    if (v >= 0 && v <= limit && !out.has(v)) out.set(v || 0, [sx, sy]);
  }
  return out;
}
