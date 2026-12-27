/** Reading a number such as (1 + r)^2/w that is made of letters standing for elements of a field. */
import { rat } from './exact';
import type { GaloisField } from './fields';
import type { Elt, Tower } from './tower';

class Fault extends Error {}
export function readElt(text: string, t: Tower, letters: Readonly<Record<string, Elt>>): { e: Elt } | { error: string } {
  const s = text.replace(/[−–]/g, '-').replace(/[·×]/g, '*').replace(/÷/g, '/').replace(/\s+/g, '');
  const names = Object.keys(letters);
  if (!s) return { error: `Type a number made of ${names.join(', ')} and fractions.` };
  if (s.length > 60) return { error: 'Keep it under 60 signs.' };
  let i = 0;
  const sum = (): Elt => {
    let out: Elt;
    if (s[i] === '-') { i++; out = t.neg(product()); } else { if (s[i] === '+') i++; out = product(); }
    while (s[i] === '+' || s[i] === '-') { const minus = s[i++] === '-'; const b = product(); out = minus ? t.sub(out, b) : t.add(out, b); }
    return out;
  };
  const product = (): Elt => {
    let out = power();
    for (;;) {
      if (s[i] === '*') { i++; out = t.mul(out, power()); }
      else if (s[i] === '/') { i++; const b = t.inv(power()); if (!b) throw new Fault('That divides by zero.'); out = t.mul(out, b); }
      else if (i < s.length && /[0-9a-zA-Zα-ω(]/.test(s[i])) out = t.mul(out, power());
      else return out;
    }
  };
  const power = (): Elt => {
    const base = atom();
    if (s[i] !== '^') return base;
    const m = /^\^(-?\d{1,2})/.exec(s.slice(i));
    if (!m || Math.abs(Number(m[1])) > 12) throw new Fault('Powers have to be whole numbers from −12 to 12.');
    i += m[0].length;
    if (Number(m[1]) < 0 && t.isZero(base)) throw new Fault('That divides by zero.');
    return t.pow(base, Number(m[1]));
  };
  const atom = (): Elt => {
    if (s[i] === '(') { i++; const e = sum(); if (s[i] !== ')') throw new Fault('A bracket is not closed.'); i++; return e; }
    const m = /^\d{1,6}/.exec(s.slice(i));
    if (m) { i += m[0].length; return t.of(rat(Number(m[0]))); }
    if (s[i] in letters) return letters[s[i++]];
    throw new Fault(i >= s.length ? 'Something is missing at the end.' : `I do not know “${s[i]}”. Use ${names.join(', ')}, whole numbers, + − * / ^ and brackets.`);
  };
  try {
    const e = sum();
    if (i < s.length) return { error: s[i] === ')' ? 'There is a closing bracket too many.' : `I cannot read “${s.slice(i, i + 5)}”.` };
    if (e.some((c) => c.n.toString().length > 40 || c.d.toString().length > 40)) return { error: 'The fractions in that number get too long.' };
    return { e };
  } catch (x) {
    if (x instanceof Fault) return { error: x.message };
    throw x;
  }
}
/** Letters that are easy to type for the generators: r for a root, w, z or i for a root of one. */
export function lettersOf(F: GaloisField): { letters: Record<string, Elt>; means: string } {
  const t = F.tower;
  const names = t.steps.map((s) => (s.name === 'ω' ? 'w' : s.name === 'ζ' ? 'z' : s.name === 'i' ? 'i' : s.name === 'α' ? 'a' : s.name === 'θ' ? 'h' : ''));
  const free = ['r', 's', 'u'];
  const letters: Record<string, Elt> = {};
  const means: string[] = [];
  names.forEach((n, k) => { const l = n || free.shift()!; letters[l] = t.gen(k); means.push(l === t.steps[k].name ? l : `${l} = ${t.steps[k].name}`); });
  return { letters, means: means.join(', ') };
}
