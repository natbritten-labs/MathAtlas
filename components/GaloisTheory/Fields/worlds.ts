import { cx, polar } from '@/lib/complex/arithmetic';
import { R0, rat } from '@/lib/galois/exact';
import { Tower, type Elt } from '@/lib/galois/tower';

export interface World { label: string; name: string; tower: Tower; letters: Record<string, Elt>; means: string; tries: string[] }
const z = [R0];
const sqrt = (d: number) => ({ name: d === -1 ? 'i' : `√${d}`, degree: 2, relation: [[rat(d)], z], value: d < 0 ? cx(0, Math.sqrt(-d)) : cx(Math.sqrt(d)) });
const cbrt = { name: '∛2', degree: 3, relation: [[rat(2)], z, z], value: cx(Math.cbrt(2)) };
const make = (label: string, name: string, t: Tower, keys: string, means: string, tries: string[]): World => ({ label, name, tower: t, letters: Object.fromEntries([...keys].map((k, i) => [k, t.gen(i)])), means, tries });
/** Fields to calculate in. Each letter stands for one adjoined number. */
export const WORLDS: Record<string, World> = {
  c: make('∛2', 'ℚ(∛2)', new Tower([cbrt]), 'r', 'r = ∛2', ['1 + r', '1/(1 + r + r^2)', 'r^2 - r', '(1 + r)^3']),
  q: make('√2', 'ℚ(√2)', new Tower([sqrt(2)]), 'r', 'r = √2', ['1 + r', '1/(3 + r)', '(1 + r)^6']),
  i: make('i', 'ℚ(i)', new Tower([sqrt(-1)]), 'i', 'i^{2} = −1', ['(3 + 4i)/5', '(1 + i)^8', '1/(2 + i)']),
  v: make('√2, √3', 'ℚ(√2, √3)', new Tower([sqrt(2), sqrt(3)]), 'rs', 'r = √2, s = √3', ['r + s', 'r*s', '1/(r + s)', '(1 + r)(1 + s)']),
  s: make('ω, ∛2', 'ℚ(ω, ∛2)', new Tower([{ name: 'ω', degree: 2, relation: [[rat(-1)], [rat(-1)]], value: polar(1, (2 * Math.PI) / 3) }, cbrt]), 'wr', 'w = ω, r = ∛2', ['w + r', 'w*r', 'r + w*r', '1 + w + w^2']),
  z: make('ζ, 5-gon', 'ℚ(ζ), ζ^{5} = 1', new Tower([{ name: 'ζ', degree: 4, relation: [[rat(-1)], [rat(-1)], [rat(-1)], [rat(-1)]], value: polar(1, (2 * Math.PI) / 5) }]), 'z', 'z = ζ, a fifth root of 1', ['z + z^4', 'z - z^2 - z^3 + z^4', '1/(1 - z)']),
};
