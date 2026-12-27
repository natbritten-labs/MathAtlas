import { gf, orbits, type Gf } from '@/lib/galois/gf';


export interface Wheel { F: Gf; m: number; orbits: number[][]; orbitOf: Int32Array }
const made = new Map<string, Wheel>();
/** The powers of γ in a circle, with the rings that x → xᵖ makes of them. */
export function wheel(p: number, n: number): Wheel {
  const key = `${p}.${n}`;
  if (!made.has(key)) {
    const o = orbits(p, n);
    const of = new Int32Array(p ** n - 1);
    o.forEach((l, i) => l.forEach((e) => (of[e] = i)));
    made.set(key, { F: gf(p, n), m: p ** n - 1, orbits: o, orbitOf: of });
  }
  return made.get(key)!;
}
export const SIZE_COLOUR = ['#f8fafc', '#a3e635', '#22d3ee', '#fbbf24', '#e879f9', '#fb923c', '#fb7185', '#38bdf8', '#a78bfa', '#2dd4bf', '#fde047', '#c084fc', '#22d3ee'];
/** The colour of a ring by its length. */
export const ringColour = (len: number) => SIZE_COLOUR[len % SIZE_COLOUR.length];
/** A number of the field as a sum of powers of γ. */
export function digitsText(d: readonly number[]): string {
  const out = d.map((c, i) => (c ? `${c === 1 && i ? '' : c}${i ? (i > 1 ? `γ^{${i}}` : 'γ') : ''}` : '')).filter(Boolean).reverse().join(' + ');
  return out || '0';
}
export function polyText(c: readonly number[], x = 'x'): string {
  return c.map((v, i) => (v ? `${v === 1 && i ? '' : v}${i ? (i > 1 ? `${x}^{${i}}` : x) : ''}` : '')).filter(Boolean).reverse().join(' + ') || '0';
}
