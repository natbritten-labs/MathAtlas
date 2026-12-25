/**
 * Finished declarations as plain text, one token per piece, so that another program can read them without running any of
 * ours. Lean's export files do the same job in a different format.
 *   P, T0, T1 …  universes      #2  the variable two binders out      .name  a name (.name~1 for a recursor's level)
 *   ( f a )  a function applied    λ A b  a function    ∀ A B  a type of functions
 */
import { type Decl, type Term, app, bvar, cnst, lam, pi, sort } from './term';

export function writeTerm(t: Term, out: string[] = []): string[] {
  switch (t.k) {
    case 'var': out.push(`#${t.i}`); break;
    case 'sort': out.push(t.u ? `T${t.u - 1}` : 'P'); break;
    case 'const': out.push(`.${t.name}${t.u === undefined ? '' : `~${t.u}`}`); break;
    case 'app': out.push('('); writeTerm(t.f, out); writeTerm(t.a, out); out.push(')'); break;
    case 'pi':
    case 'lam': out.push(t.k === 'pi' ? '∀' : 'λ'); writeTerm(t.a, out); writeTerm(t.b, out); break;
    default: throw new Error('an unfinished term cannot be exported');
  }
  return out;
}
/** Read a term back, or null if the tokens do not make one. */
export function readTokens(ts: readonly string[]): Term | null {
  let i = 0;
  const go = (): Term | null => {
    const t = ts[i++];
    if (t === undefined) return null;
    if (t === 'P') return sort(0);
    if (/^T\d$/.test(t)) return sort(Number(t[1]) + 1);
    if (/^#\d+$/.test(t)) return bvar(Number(t.slice(1)));
    if (t[0] === '.') {
      const [name, u] = t.slice(1).split('~');
      return u === undefined ? cnst(name) : cnst(name, Number(u));
    }
    if (t === '(') {
      const f = go();
      const a = f && go();
      return f && a && ts[i++] === ')' ? app(f, a) : null;
    }
    if (t === '∀' || t === 'λ') {
      const a = go();
      const b = a && go();
      return a && b && (t === '∀' ? pi('x', a, b) : lam('x', a, b));
    }
    return null;
  };
  const t = go();
  return i === ts.length ? t : null;
}
export const writeDecl = (d: Decl): string =>
  d.k === 'inductive'
    ? [`type ${d.name} ${d.params} : ${writeTerm(d.type).join(' ')}`, ...d.ctors.map((c) => `  | ${c.name} : ${writeTerm(c.type).join(' ')}`)].join('\n')
    : `${d.k === 'axiom' ? 'axiom' : 'def'} ${d.name} : ${writeTerm(d.type).join(' ')}${d.k === 'def' ? ` := ${writeTerm(d.value).join(' ')}` : ''}`;
