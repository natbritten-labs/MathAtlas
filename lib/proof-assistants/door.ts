/**
 * Milner's idea in thirty lines. A theorem is an object that only this file can make. Any program may combine theorems by
 * the three rules, and none can write one down directly.
 */
export type Formula = { k: 'atom'; name: string } | { k: 'imp'; a: Formula; b: Formula };
export const text = (f: Formula, inner = false): string => (f.k === 'atom' ? f.name : inner ? `(${text(f)})` : `${text(f.a, true)} → ${text(f.b)}`);
export const equal = (a: Formula, b: Formula): boolean => (a.k === 'atom' ? b.k === 'atom' && a.name === b.name : b.k === 'imp' && equal(a.a, b.a) && equal(a.b, b.b));

const KEY = Symbol('the door');
export class Theorem {
  constructor(key: symbol, readonly given: readonly Formula[], readonly says: Formula) {
    if (key !== KEY) throw new Error('only the rules can make a theorem');
  }
}
const join = (a: readonly Formula[], b: readonly Formula[]) => [...a, ...b.filter((x) => !a.some((y) => equal(x, y)))];
/** From p, p follows. */
export const assume = (p: Formula): Theorem => new Theorem(KEY, [p], p);
/** If q follows with the help of p, then p → q follows without it. */
export const discharge = (p: Formula, t: Theorem): Theorem => new Theorem(KEY, t.given.filter((x) => !equal(x, p)), { k: 'imp', a: p, b: t.says });
/** From p → q and p, q follows. */
export function detach(f: Theorem, x: Theorem): Theorem {
  if (f.says.k !== 'imp') throw new Error(`${text(f.says)} is not an “if … then”`);
  if (!equal(f.says.a, x.says)) throw new Error(`the first needs ${text(f.says.a)}, and the second gives ${text(x.says)}`);
  return new Theorem(KEY, join(f.given, x.given), f.says.b);
}
/** Is a theorem true whatever the letters stand for? This looks at every case, and the rules know nothing of it. */
export function valid(t: Pick<Theorem, 'given' | 'says'>): boolean {
  const names = new Set<string>();
  const collect = (f: Formula): void => {
    if (f.k === 'atom') names.add(f.name);
    else {
      collect(f.a);
      collect(f.b);
    }
  };
  [...t.given, t.says].forEach(collect);
  const all = [...names];
  for (let m = 0; m < 2 ** all.length; m++) {
    const val = (f: Formula): boolean => (f.k === 'atom' ? Boolean((m >> all.indexOf(f.name)) & 1) : !val(f.a) || val(f.b));
    if (t.given.every(val) && !val(t.says)) return false;
  }
  return true;
}
