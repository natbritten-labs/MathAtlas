/** Random damage to finished proofs: what a buggy tactic, a flipped bit or a careless copy might do. */
import { type Decl, type Term, bvar, constants, size } from './term';

export type Rng = () => number;
/** Mulberry32: the same seed always gives the same damage. */
export function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** The nth node of a term, counting in reading order, replaced. */
function editAt(t: Term, n: number, edit: (t: Term, depth: number) => Term): Term {
  let left = n;
  const go = (s: Term, depth: number): Term => {
    if (left-- === 0) return edit(s, depth);
    if (left < 0) return s;
    if (s.k === 'app') {
      const f = go(s.f, depth);
      return left < 0 ? { ...s, f } : { ...s, f, a: go(s.a, depth) };
    }
    if (s.k === 'pi' || s.k === 'lam') {
      const a = go(s.a, depth);
      return left < 0 ? { ...s, a } : { ...s, a, b: go(s.b, depth + 1) };
    }
    return s;
  };
  return go(t, 0);
}
const nth = (t: Term, n: number): Term => {
  let out = t;
  editAt(t, n, (s) => (out = s));
  return out;
};
export type Damage = 'variable' | 'name' | 'swap' | 'drop' | 'copy';
export const DAMAGE: Record<Damage, string> = {
  variable: 'points a variable at a different binder',
  name: 'uses a different lemma',
  swap: 'swaps two arguments',
  drop: 'leaves out a step',
  copy: 'copies one part of the proof over another',
};
export function damage(t: Term, kind: Damage, rng: Rng, names: readonly string[]): Term {
  const n = size(t);
  const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(rng() * xs.length)];
  // Try places at random until the edit applies somewhere.
  for (let i = 0; i < 60; i++) {
    const at = Math.floor(rng() * n);
    const s = nth(t, at);
    if (kind === 'variable' && s.k === 'var') {
      const out = editAt(t, at, (_, depth) => bvar(depth > 1 ? (s.i + 1 + Math.floor(rng() * (depth - 1))) % depth : s.i));
      return out;
    }
    if (kind === 'name' && s.k === 'const' && names.length) return editAt(t, at, () => ({ k: 'const', name: pick(names) }));
    if (kind === 'swap' && s.k === 'app' && s.f.k === 'app') return editAt(t, at, () => ({ k: 'app', f: { k: 'app', f: (s.f as typeof s).f, a: s.a }, a: (s.f as typeof s).a }));
    if (kind === 'drop' && s.k === 'app') return editAt(t, at, () => s.a);
    if (kind === 'copy') return editAt(t, at, () => nth(t, Math.floor(rng() * n)));
  }
  return t;
}
export const usesNames = (d: Extract<Decl, { k: 'def' }>): string[] => [...constants(d.value)];
