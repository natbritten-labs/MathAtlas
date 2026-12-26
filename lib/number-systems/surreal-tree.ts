/**
 * The tree of surreal numbers up to every day before ω², laid out so that order runs from left to right.
 *
 * Days come in bands: 0, 1, 2, …, then ω, ω + 1, …, then ω·2 and so on. In every band the numbers form a
 * binary tree under the band's root. A branch that goes one way for ever ends at the root of a new band.
 * Branches that turn for ever, such as the one to 1/3, end at the other real numbers and are not followed.
 */
import { q } from '@/lib/real-analysis/rational';
import { addS, power, real, textS, type Surreal, NONE } from './surreal';

/** The share by which every step gets shorter. Below 1/2 it leaves gaps, and the later bands live in them. */
const R = 0.4;
const EDGE = 0.25;
const GAP = (1 - 2 * R) / (1 - R);
export type Turn = '+' | '-';
/** A = just above the number reached, B = just below it, R and L = past everything in the band. */
export type Jump = 'A' | 'B' | 'R' | 'L';
/** The nearest older numbers on one side: none, one, or an endless list that closes in. */
export type Side = { kind: 'none' } | { kind: 'one'; text: string } | { kind: 'list'; text: string };
export interface Band {
  /** How many times ω days have passed. */
  index: number;
  /** Everything here is base + (coefficient)·U + (dyadic)·ω^−n, or base + (dyadic with first sign `start`)·ω^−n. */
  base: Surreal;
  n: number;
  /** Set for bands of the first kind: the power of ω above, and the signs of its coefficient. */
  upper: { exponent: number; signs: string } | null;
  start: '' | Turn;
  x: number;
  spread: number;
  left: Side;
  right: Side;
  path: string;
}
export interface TreeNode { path: string; value: Surreal; x: number; band: Band; signs: string; left: Side; right: Side }

export function fromSigns(signs: string): number {
  let [lo, hi, at] = [-Infinity, Infinity, 0];
  for (const s of signs) {
    if (s === '+') lo = at; else hi = at;
    at = lo === -Infinity ? hi - 1 : hi === Infinity ? lo + 1 : (lo + hi) / 2;
  }
  return at;
}
const dyadic = (v: number) => { let d = 1; while (!Number.isInteger(v * d) && d < 2 ** 40) d *= 2; return q(v * d, d); };
const times = (v: number, exponent: number): Surreal => (exponent === 0 ? real(dyadic(v)) : power(real(dyadic(exponent)), dyadic(v)));

/** ω^{−1} as ε and so on, for reading. */
export const plainS = (v: Surreal): string => textS(v)
  .replace(/ω\^\{−1\}/g, 'ε').replace(/ω\^\{−2\}/g, 'ε²').replace(/ω\^\{−3\}/g, 'ε³').replace(/ω\^\{−1\/2\}/g, '√ε').replace(/ω\^\{−3\/2\}/g, 'ε√ε').replace(/ω\^\{−5\/2\}/g, 'ε²√ε').replace(/ω\^\{1\/2\}/g, '√ω').replace(/ω\^\{2\}/g, 'ω²').replace(/ω\^\{3\}/g, 'ω³').replace(/ω\^\{4\}/g, 'ω⁴')
  .replace(/\((\d+)\/(\d+)\)((?:√ω|√ε|[ωε²³⁴√])+)/g, (_, a: string, b: string, u: string) => `${a === '1' ? '' : a}${u}/${b}`);

export const FIRST: Band = { index: 0, base: NONE, n: 0, upper: { exponent: 1, signs: '' }, start: '', x: 0, spread: 1, left: { kind: 'none' }, right: { kind: 'none' }, path: '' };
export function valueIn(band: Band, signs: string): Surreal {
  const own = times(fromSigns(band.start + signs), -band.n);
  const top = band.upper ? times(fromSigns(band.upper.signs), band.upper.exponent) : NONE;
  return addS(band.base, addS(top, own));
}
export const xIn = (band: Band, signs: string): number => { let [x, d] = [band.x, band.spread]; for (const s of signs) { d *= R; x += s === '+' ? d : -d; } return x; };
/** Half the width that a band needs, with all the bands at its edges. */
export const halfWidth = (spread: number): number => (2 * spread * R) / (1 - R);
const one = (v: Surreal): Side => ({ kind: 'one', text: plainS(v) });
const list = (...v: Surreal[]): Side => ({ kind: 'list', text: `${v.map(plainS).join(', ')}, …` });
export function nodeIn(band: Band, signs: string): TreeNode {
  const [up, down] = [signs.lastIndexOf('+'), signs.lastIndexOf('-')];
  return {
    path: band.path + signs, value: valueIn(band, signs), x: xIn(band, signs), band, signs,
    left: up < 0 ? band.left : one(valueIn(band, signs.slice(0, up))),
    right: down < 0 ? band.right : one(valueIn(band, signs.slice(0, down))),
  };
}
/** The band at the end of an endless branch. */
export function jump(band: Band, signs: string, to: Jump): Band {
  const index = band.index + 1;
  const path = band.path + signs + to;
  if (to === 'A' || to === 'B') {
    const s = to === 'A' ? 1 : -1;
    const v = valueIn(band, signs);
    const step = band.spread * R ** signs.length;
    const near = (k: number) => valueIn(band, signs + (s > 0 ? '+' : '-') + (s > 0 ? '-' : '+').repeat(k));
    const far = list(near(0), near(1), near(2));
    return { index, base: v, n: band.n + 1, upper: null, start: s > 0 ? '+' : '-', x: xIn(band, signs) + (s * step * R * GAP) / 2, spread: (0.95 * step * (1 - 2 * R)) / 4, left: s > 0 ? one(v) : far, right: s > 0 ? far : one(v), path };
  }
  const s = to === 'R' ? 1 : -1;
  const t = s > 0 ? '+' : '-';
  const run = list(valueIn(band, ''), valueIn(band, t), valueIn(band, t + t));
  const spread = band.spread * EDGE;
  const place = { index, x: band.x + s * ((band.spread * R) / (1 - R) + halfWidth(spread)), spread, left: s > 0 ? run : band.left, right: s > 0 ? band.right : run, path };
  if (band.upper) return { ...place, base: band.base, n: band.n, upper: { exponent: band.upper.exponent, signs: band.upper.signs + t }, start: '' };
  // Below ε, 2ε, … and above 0 the classes ε², ε³ follow. In the other direction comes √ε, half-way in the exponent.
  if (band.start === t) return { ...place, base: band.base, n: band.n, upper: { exponent: 0.5 - band.n, signs: t }, start: '' };
  return { ...place, base: band.base, n: band.n + 1, upper: null, start: band.start };
}
/** Follows a path such as "+A-" from 0. */
export function walk(path: string): TreeNode {
  let [band, signs] = [FIRST, ''];
  for (const c of path) if (c === '+' || c === '-') signs += c; else { band = jump(band, signs, c as Jump); signs = ''; }
  return nodeIn(band, signs);
}
/** The day before, or for the root of a band the number at which its endless branch set out. */
export function olderPath(path: string): string { return path.slice(0, -1); }
export const dayText = (node: TreeNode): string => { const { index } = node.band; const b = node.signs.length; const a = index === 0 ? '' : index === 1 ? 'ω' : `ω·${index}`; return a ? (b ? `${a} + ${b}` : a) : String(b); };
/** All signs from 0, with endless runs written with dots. */
export function signText(path: string): string {
  let out = '';
  for (const c of path) out += c === '+' ? '+' : c === '-' ? '−' : c === 'A' ? '+−−−… ' : c === 'B' ? '−+++… ' : c === 'R' ? '+++… ' : '−−−… ';
  return out.trim() || 'none';
}
/** One sign per day, as (sign, how many times ω days or single days), to compare two paths. */
export function longSigns(path: string, endless = 12): string {
  let out = '';
  let used = 0;
  const fill = (c: string) => { while (used < endless) { out += c; used++; } used = 0; };
  for (const c of path) {
    if (c === '+' || c === '-') { out += c; used++; } else if (c === 'A') { out += '+'; used++; fill('-'); } else if (c === 'B') { out += '-'; used++; fill('+'); } else fill(c === 'R' ? '+' : '-');
  }
  return out;
}
