/** Every formula with two letters up to a given number of signs, sorted by its truth table, with the depth of its shortest truth tree. */
import { type Formula, and, atom, imp, not, or } from './formula';
import { expansion, refutationDepth, type Expansion } from './tableau';

/** All formulas in p and q by size, smallest first. */
export function formulasUpTo(max: number): Formula[] {
  const by: Formula[][] = [[], [atom('p'), atom('q')]];
  for (let n = 2; n <= max; n++) {
    const now = by[n - 1].map(not);
    for (let i = 1; i <= n - 2; i++) for (const a of by[i]) for (const b of by[n - 1 - i]) now.push(and(a, b), or(a, b), imp(a, b));
    by.push(now);
  }
  return by.flat();
}
/** The truth table as four bits: the bit at 2p + q. */
export function tableOf(f: Formula): number {
  switch (f.k) {
    case 'atom': return f.p === 'p' ? 0b1100 : 0b1010;
    case 'not': return 15 & ~tableOf(f.a);
    case 'and': return tableOf(f.a) & tableOf(f.b);
    case 'or': return tableOf(f.a) | tableOf(f.b);
    case 'imp': return (15 & ~tableOf(f.a)) | tableOf(f.b);
    default: throw new Error('only connectives here');
  }
}
export type RuleBook = 'usual' | 'missing' | 'wrong';
/** The usual rules; without the rule for a denied “or”; or with “or” taken apart as if it were “and”. */
const RULES: Record<RuleBook, (f: Formula) => Expansion> = {
  usual: expansion,
  missing: (f) => (f.k === 'not' && f.a.k === 'or' ? { kind: 'none' } : expansion(f)),
  wrong: (f) => (f.k === 'or' ? { kind: 'straight', adds: [f.a, f.b], rule: '∨' } : expansion(f)),
};
export function proofDepths(fs: readonly Formula[], book: RuleBook): number[] {
  const memo = new Map<string, number>();
  return fs.map((f) => refutationDepth([not(f)], memo, 30, RULES[book]));
}
