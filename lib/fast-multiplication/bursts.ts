/**
 * Fireworks that count multiplications. To multiply two large tables with a scheme, cut them into blocks and use the scheme on the
 * blocks: every product of the scheme is again a product of two tables, so the scheme is used inside it, and so on. A shell
 * bursts into one star for each product, every star bursts in the same way, and a last spark is one multiplication of two numbers.
 *
 * A spark is named by its place among the sparks of its burst level: its digits, in base `products`, are the products it came through.
 */
import { publishedSchemes } from './published';
import { ORDINARY, STRASSEN_METHOD, countWork } from './run';
import { plainAdditions, schoolbookScheme, type Scheme } from './scheme';

export type RuleId = 'ordinary' | 'strassen' | 'laderman';
export interface Rule {
  id: RuleId;
  scheme: Scheme;
  /** A table is cut into side × side blocks at every burst */
  side: number;
  products: number;
  additions: number;
  /** The most bursts that are drawn, so that no spark has to be left out */
  deepest: number;
}

const three = publishedSchemes().find((s) => s.id === '3×3×3:23')!.scheme;
export const RULES: Record<RuleId, Rule> = {
  ordinary: { id: 'ordinary', scheme: schoolbookScheme(2, 2, 2), side: 2, products: ORDINARY.products, additions: ORDINARY.additions, deepest: 5 },
  strassen: { id: 'strassen', scheme: STRASSEN_METHOD.scheme!, side: 2, products: STRASSEN_METHOD.products, additions: STRASSEN_METHOD.additions, deepest: 5 },
  laderman: { id: 'laderman', scheme: three, side: 3, products: three.u.length, additions: plainAdditions(three), deepest: 3 },
};

/** Go through every burst, star by star, and count what is there after each one. Nothing is worked out by a power. */
export function countSparks(rule: Rule, depth: number): number[] {
  const seen = new Array<number>(depth + 1).fill(0);
  const burst = (level: number) => {
    seen[level]++;
    if (level < depth) for (let k = 0; k < rule.scheme.u.length; k++) burst(level + 1);
  };
  burst(0);
  return seen;
}

/** Which product a spark took at each burst, first burst first */
export function routeOf(rule: Rule, depth: number, spark: number): number[] {
  const route = new Array<number>(depth);
  for (let level = depth - 1; level >= 0; level--) {
    route[level] = spark % rule.products;
    spark = Math.floor(spark / rule.products);
  }
  return route;
}

type Table = Float64Array;
const blocks = (x: Table, side: number): Table[] => {
  const n = Math.round(Math.sqrt(x.length));
  const h = n / side;
  return Array.from({ length: side * side }, (_, q) => Float64Array.from({ length: h * h }, (__, e) => x[(Math.floor(q / side) * h + Math.floor(e / h)) * n + (q % side) * h + (e % h)]));
};
const mix = (parts: readonly Table[], weights: readonly number[]): Table => {
  const out = new Float64Array(parts[0].length);
  parts.forEach((part, i) => { if (weights[i]) for (let e = 0; e < out.length; e++) out[e] += weights[i] * part[e]; });
  return out;
};

/** What every last spark multiplies to, in the order of the sparks, for two square tables with side ** depth rows */
export function burst(rule: Rule, depth: number, a: Table, b: Table): Float64Array {
  let now: [Table, Table][] = [[a, b]];
  for (let level = 0; level < depth; level++) {
    now = now.flatMap(([x, y]) => {
      const [xs, ys] = [blocks(x, rule.side), blocks(y, rule.side)];
      return rule.scheme.u.map((u, k): [Table, Table] => [mix(xs, u), mix(ys, rule.scheme.v[k])]);
    });
  }
  return Float64Array.from(now, ([x, y]) => x[0] * y[0]);
}

/** Run the bursts backwards: add the sparks of each burst with the scheme's plus and minus signs, until one table is left */
export function gather(rule: Rule, depth: number, sparks: Float64Array): Table {
  const { side, products, scheme } = rule;
  let now: Table[] = Array.from(sparks, (x) => Float64Array.of(x));
  for (let level = 0; level < depth; level++) {
    const h = Math.round(Math.sqrt(now[0].length));
    now = Array.from({ length: now.length / products }, (_, star) => {
      const parts = now.slice(star * products, (star + 1) * products);
      const out = new Float64Array((side * h) ** 2);
      for (let c = 0; c < side * side; c++) {
        const block = mix(parts, scheme.w.map((w) => w[c]));
        block.forEach((x, e) => { out[(Math.floor(c / side) * h + Math.floor(e / h)) * side * h + (c % side) * h + (e % h)] = x; });
      }
      return out;
    });
  }
  return now[0];
}

const LOW = '₀₁₂₃₄₅₆₇₈₉';
const place = (side: number, i: number) => `${LOW[Math.floor(i / side) + 1]}${LOW[(i % side) + 1]}`;
function sum(weights: readonly number[], name: (i: number) => string): string {
  const order = weights.flatMap((w, i) => (w ? [i] : []));
  // Start with a plus where there is one, as people write it
  const plus = order.findIndex((i) => weights[i] > 0);
  if (plus > 0) order.unshift(...order.splice(plus, 1));
  return order.map((i, k) => `${weights[i] < 0 ? (k ? ' − ' : '−') : k ? ' + ' : ''}${name(i)}`).join('');
}
/** Product k of the scheme (from 0), written out: (A₁₁ + A₂₂) × (B₁₁ + B₂₂) */
export function formulaOf({ scheme, side }: Rule, k: number): string {
  const part = (weights: readonly number[], letter: string) => {
    const words = sum(weights, (i) => letter + place(side, i));
    return words.includes(' ') || words.startsWith('−') ? `(${words})` : words;
  };
  return `${part(scheme.u[k], 'A')} × ${part(scheme.v[k], 'B')}`;
}
/** Block c of the answer (from 0) as a sum of numbered products: 1 + 4 − 5 + 7 */
export const answerOf = ({ scheme }: Rule, c: number): string => sum(scheme.w.map((w) => w[c]), (k) => `${k + 1}`);

/** Everything a full run costs, when the scheme is used all the way down to single numbers */
export function costOf(rule: Rule, depth: number) {
  const rows = rule.side ** depth;
  const { mul, add } = countWork(rule.side, rule.products, rule.additions, rows);
  const plain = countWork(rule.side, rule.side ** 3, 0, rows, rows);
  return { rows, mul, add, plain };
}
