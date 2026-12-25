/** Does a function that calls itself come to an end? A measure that always goes down shows that it does. */
import type { Expr } from './parser';
import { value } from './evaluate';

export interface Recursion {
  id: string;
  name: string;
  /** The definition, as shown. */
  text: string;
  args: string[];
  calls: (xs: number[]) => number[][];
  /** A measure that does not work, to start from, and one that does if there is one. */
  first: string;
  works: string | null;
  note: string;
}
export const RECURSIONS: readonly Recursion[] = [
  { id: 'gcd', name: 'gcd', text: 'gcd a b = if b = 0 then a else gcd b (a % b)', args: ['a', 'b'], calls: ([a, b]) => (b === 0 ? [] : [[b, a % b]]), first: 'a', works: 'b', note: 'a can go up, as in gcd 3 5, which calls gcd 5 3. But a % b is always below b.' },
  { id: 'up', name: 'climb', text: 'climb n = if 10 ≤ n then n else climb (n + 1)', args: ['n'], calls: ([n]) => (n >= 10 ? [] : [[n + 1]]), first: 'n', works: '10 - n', note: 'n goes up, so measure the distance still to go.' },
  { id: 'riffle', name: 'riffle', text: 'riffle a b = if a = 0 then b else riffle b (a - 1)', args: ['a', 'b'], calls: ([a, b]) => (a === 0 ? [] : [[b, a - 1]]), first: 'a', works: 'a + b', note: 'The two change places, so neither goes down every time. Their sum does.' },
  { id: 'half', name: 'digits', text: 'digits n = if n = 0 then 0 else 1 + digits (n / 2)', args: ['n'], calls: ([n]) => (n === 0 ? [] : [[Math.floor(n / 2)]]), first: '5 - n', works: 'n', note: 'n itself works: half of n is less than n, unless n is 0.' },
  { id: 'gap', name: 'meet', text: 'meet a b = if a < b then meet (a + 1) b else if b < a then meet a (b + 1) else a', args: ['a', 'b'], calls: ([a, b]) => (a < b ? [[a + 1, b]] : b < a ? [[a, b + 1]] : []), first: 'a + b', works: '(a - b) + (b - a)', note: 'Subtraction stops at 0 here, so adding both differences gives the distance.' },
  { id: 'collatz', name: 'collatz', text: 'collatz n = if n ≤ 1 then n else if even n then collatz (n / 2) else collatz (3 * n + 1)', args: ['n'], calls: ([n]) => (n <= 1 ? [] : [[n % 2 ? 3 * n + 1 : n / 2]]), first: 'n', works: null, note: 'Nobody has found a measure that works. Whether this always stops is the Collatz conjecture.' },
];
export interface Trial {
  calls: number;
  /** The first call whose measure is not smaller. */
  bad?: { from: number[]; to: number[]; before: number; after: number };
  grid: ('ends' | 'down' | 'bad')[];
}
export function tryMeasure(r: Recursion, measure: Expr, limit: number): Trial {
  const of = (xs: number[]) => value(measure, Object.fromEntries(r.args.map((a, i) => [a, xs[i]])));
  const out: Trial = { calls: 0, grid: [] };
  const visit = (xs: number[]) => {
    const next = r.calls(xs);
    let state: Trial['grid'][number] = next.length ? 'down' : 'ends';
    for (const to of next) {
      out.calls++;
      const [before, after] = [of(xs), of(to)];
      if (after >= before) {
        state = 'bad';
        out.bad ??= { from: xs, to, before, after };
      }
    }
    out.grid.push(state);
  };
  if (r.args.length === 1) for (let n = 0; n <= limit; n++) visit([n]);
  else for (let a = 0; a <= limit; a++) for (let b = 0; b <= limit; b++) visit([a, b]);
  return out;
}
