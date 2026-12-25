/** Terms as readable text. Nothing here is trusted: a printer can mislead a reader, but it cannot make a proof pass. */
import { type Term, constants, fresh, open, size, spine, uses } from './term';

const INFIX: Record<string, [sign: string, level: number, side: 'left' | 'right' | 'none', args: number]> = {
  Eq: ['=', 50, 'none', 3], And: ['∧', 35, 'right', 2], Or: ['∨', 30, 'right', 2], Iff: ['↔', 20, 'none', 2],
  add: ['+', 65, 'left', 2], mul: ['*', 70, 'left', 2], le: ['≤', 50, 'none', 2],
};
/** A numeral, if the term is one. */
export function numeral(t: Term): number | null {
  let n = 0;
  while (t.k === 'app' && t.f.k === 'const' && t.f.name === 'Nat.succ') {
    n++;
    t = t.a;
  }
  return t.k === 'const' && t.name === 'Nat.zero' ? n : null;
}
const sortName = (u: number) => (u === 0 ? 'Prop' : u === 1 ? 'Type' : `Type ${u - 1}`);

/** Which leading arguments of a name are usually left unsaid. Filled in by whoever loads a library. */
export const HIDDEN = new Map<string, number>();

/** The most nodes that are written out. */
const LONGEST = 20_000;

export interface Style {
  /** Show every argument and no signs: what the kernel sees. */
  full?: boolean;
}
export function print(t: Term, style: Style = {}): string {
  if (size(t, LONGEST) >= LONGEST) return '(a term too large to print)';
  const taken = constants(t);
  const go = (t: Term, level: number): string => {
    const wrap = (at: number, s: string) => (at < level ? `(${s})` : s);
    switch (t.k) {
      case 'var': return `#${t.i}`;
      case 'free': return t.x;
      case 'meta': return '?';
      case 'sort': return t.u > 1 ? wrap(90, sortName(t.u)) : sortName(t.u);
      case 'const': return t.name === 'Nat.zero' && !style.full ? '0' : t.u === undefined ? t.name : t.u === 0 ? t.name.replace(/\.rec$/, '.ind') : t.u === 1 ? t.name : `${t.name}.{${t.u}}`;
      case 'pi':
      case 'lam': {
        const used = uses(t.b);
        const x = fresh(used || t.k === 'lam' ? pick(t.x, t.b, taken) : '_', t.a);
        if (t.k === 'pi' && !used) {
          if (!style.full && t.b.k === 'const' && t.b.name === 'False') return wrap(80, `¬${go(t.a, 81)}`);
          return wrap(25, `${go(t.a, 26)} → ${go(open(t.b, x), 25)}`);
        }
        const names = [x.x];
        let b = open(t.b, x);
        const a = go(t.a, 0);
        // Run together binders with the same type.
        while (b.k === t.k && (t.k === 'lam' || uses(b.b)) && !b.implicit === !t.implicit && go(b.a, 0) === a) {
          const y = fresh(pick(b.x, b.b, taken, names), b.a);
          names.push(y.x);
          b = open(b.b, y);
        }
        const [l, r] = t.implicit ? ['{', '}'] : ['(', ')'];
        return wrap(0, t.k === 'pi' ? `∀ ${l}${names.join(' ')} : ${a}${r}, ${go(b, 0)}` : `fun ${l}${names.join(' ')} : ${a}${r} => ${go(b, 0)}`);
      }
      case 'app': {
        const [h, args] = spine(t);
        if (h.k === 'meta') return '?'; // a gap, with the locals it may use
        if (!style.full) {
          const n = numeral(t);
          if (n !== null) return String(n);
          if (h.k === 'const') {
            const sign = INFIX[h.name];
            if (sign && args.length === sign[3]) {
              const [a, b] = args.slice(-2);
              return wrap(sign[1], `${go(a, sign[1] + (sign[2] === 'left' ? 0 : 1))} ${sign[0]} ${go(b, sign[1] + (sign[2] === 'right' ? 0 : 1))}`);
            }
            if (h.name === 'Exists' && args.length === 2 && args[1].k === 'lam') {
              const x = fresh(pick(args[1].x, args[1].b, taken), args[0]);
              return wrap(0, `∃ (${x.x} : ${go(args[0], 0)}), ${go(open(args[1].b, x), 0)}`);
            }
            const shown = args.slice(HIDDEN.get(h.name) ?? 0);
            return shown.length ? wrap(90, [go(h, 90), ...shown.map((a) => go(a, 91))].join(' ')) : go(h, 91);
          }
        }
        return wrap(90, [go(h, 90), ...args.map((a) => go(a, 91))].join(' '));
      }
    }
  };
  return go(t, 0);
}
/** A name for a binder that does not clash with anything already visible in its body. */
function pick(x: string, body: Term, taken: ReadonlySet<string>, also: readonly string[] = []): string {
  const names = new Set(also);
  const look = (t: Term): void => {
    if (t.k === 'free') names.add(t.x);
    else if (t.k === 'app') { look(t.f); look(t.a); } else if (t.k === 'pi' || t.k === 'lam') { look(t.a); look(t.b); }
  };
  look(body);
  let name = x === '_' ? 'x' : x;
  while (names.has(name) || taken.has(name)) name += '′';
  return name;
}
/** Printed and cut to a length that fits in a message. */
export function show(t: Term, limit = 200): string {
  const s = print(t);
  return s.length > limit ? `${s.slice(0, limit - 1)}…` : s;
}
