/** Whole numbers in six ancient ways of writing, and a calculation in each. */
export type ScriptId = 'egypt' | 'babylon' | 'rome' | 'maya' | 'china' | 'india';
export interface ScriptInfo { id: ScriptId; name: string; most: number; least: number; kind: string }
export const SCRIPTS: readonly ScriptInfo[] = [
  { id: 'egypt', name: 'Egyptian', least: 1, most: 9_999_999, kind: 'A sign for each power of ten, repeated as often as needed. The order carries no value.' },
  { id: 'babylon', name: 'Babylonian', least: 1, most: 12_959_999, kind: 'Places worth 1, 60, 3600 and so on. Inside a place, wedges for ten and one.' },
  { id: 'rome', name: 'Roman', least: 1, most: 3999, kind: 'Letters that add up. The habit of writing IV for four became the rule only later.' },
  { id: 'maya', name: 'Maya', least: 0, most: 3_199_999, kind: 'Places stacked upwards, base 20, with dots for one, bars for five and a shell for zero.' },
  { id: 'china', name: 'Counting rods', least: 1, most: 9_999_999, kind: 'Places in base ten, laid out with rods. Upright and flat digits take turns, and an empty place is left empty.' },
  { id: 'india', name: 'Indian–Arabic', least: 0, most: 9_999_999, kind: 'Ten digits and places in base ten, with a zero that is written.' },
];
export const scriptOf = (id: ScriptId) => SCRIPTS.find((s) => s.id === id)!;

/** Digits in a base, highest place first. */
export function placesOf(n: number, base: number): number[] {
  const out: number[] = [];
  for (let v = n; v > 0; v = Math.floor(v / base)) out.unshift(v % base);
  return out.length ? out : [0];
}
/** How many of each power of ten, the largest first: [power, count]. */
export const egyptian = (n: number): [number, number][] => placesOf(n, 10).map((c, i, all): [number, number] => [all.length - 1 - i, c]).filter(([, c]) => c > 0);
const ROMAN: [number, string][] = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
export function roman(n: number): string {
  let [left, out] = [n, ''];
  for (const [v, s] of ROMAN) while (left >= v) { out += s; left -= v; }
  return out;
}
const VALUE: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
export const fromRoman = (s: string): number => [...s].reduce((t, c, i) => t + (VALUE[c] < (VALUE[s[i + 1]] ?? 0) ? -1 : 1) * VALUE[c], 0);
/** The older style without subtraction: IIII for IV and so on, in falling order. */
export const plainRoman = (n: number): string => {
  let [left, out] = [n, ''];
  for (const c of 'MDCLXVI') while (left >= VALUE[c]) { out += c; left -= VALUE[c]; }
  return out;
};
/** How many strokes, wedges, signs, letters or digits it takes. */
export function marks(id: ScriptId, n: number): number {
  const sum = (v: number[]) => v.reduce((a, b) => a + b, 0);
  switch (id) {
    case 'egypt': return sum(placesOf(n, 10));
    case 'babylon': return sum(placesOf(n, 60).map((d) => Math.floor(d / 10) + (d % 10)));
    case 'rome': return roman(n).length;
    case 'maya': return sum(placesOf(n, 20).map((d) => (d ? Math.floor(d / 5) + (d % 5) : 1)));
    case 'china': return sum(placesOf(n, 10).map((d) => (d > 5 ? d - 4 : d)));
    case 'india': return placesOf(n, 10).length;
  }
}

/* ---------------------------------------------------------------------------- calculations */

export interface Doubling { rows: { power: number; value: number; used: boolean }[]; product: number }
/** Egyptian multiplication: double, then add the lines that make up the first factor. */
export function doubling(a: number, b: number): Doubling {
  const rows: Doubling['rows'] = [];
  for (let p = 1, v = b; p <= a; p *= 2, v *= 2) rows.push({ power: p, value: v, used: false });
  let left = a;
  for (let i = rows.length - 1; i >= 0; i--) if (rows[i].power <= left) { rows[i].used = true; left -= rows[i].power; }
  return { rows, product: rows.reduce((s, r) => s + (r.used ? r.value : 0), 0) };
}
export interface Carry { base: number; a: number[]; b: number[]; raw: number[]; carries: number[]; sum: number[] }
/** Adding place by place in base 10, 20 or 60. All lists have the same length, highest place first. */
export function addPlaces(x: number, y: number, base: number): Carry {
  const sum = placesOf(x + y, base);
  const pad = (v: number[]) => [...new Array<number>(Math.max(0, sum.length - v.length)).fill(0), ...v];
  const [a, b] = [pad(placesOf(x, base)), pad(placesOf(y, base))];
  const raw = a.map((v, i) => v + b[i]);
  const carries = raw.map(() => 0);
  for (let i = raw.length - 1; i > 0; i--) carries[i - 1] = raw[i] + carries[i] >= base ? 1 : 0;
  return { base, a, b, raw, carries, sum };
}
export interface Merge { text: string; note: string }
/** Roman addition: undo the subtractions, pour the letters together, sort them, and trade up. */
export function mergeRoman(x: number, y: number): Merge[] {
  const steps: Merge[] = [{ text: `${roman(x)} and ${roman(y)}`, note: 'The two numbers' }];
  const [p, r] = [plainRoman(x), plainRoman(y)];
  if (p !== roman(x) || r !== roman(y)) steps.push({ text: `${p} and ${r}`, note: 'Write IV, IX and the like as IIII, VIIII' });
  let bag = [...(p + r)].sort((u, v) => VALUE[v] - VALUE[u]).join('');
  steps.push({ text: bag, note: 'Pour them together and sort' });
  const trades: [string, string][] = [['IIIII', 'V'], ['VV', 'X'], ['XXXXX', 'L'], ['LL', 'C'], ['CCCCC', 'D'], ['DD', 'M']];
  for (const [from, to] of trades) while (bag.includes(from)) {
    bag = [...bag.replace(from, to)].sort((u, v) => VALUE[v] - VALUE[u]).join('');
    steps.push({ text: bag, note: `Trade ${from} for ${to}` });
  }
  if (x + y <= 3999 && bag !== roman(x + y)) steps.push({ text: roman(x + y), note: 'Write it with subtractions again' });
  return steps;
}
export interface Lattice { a: number[]; b: number[]; cells: [number, number][][]; diagonals: number[]; carried: number[]; product: number }
/** Multiplication on a lattice, adding along the diagonals from the last one. */
export function lattice(x: number, y: number): Lattice {
  const [a, b] = [placesOf(x, 10), placesOf(y, 10)];
  const cells = b.map((v) => a.map((u): [number, number] => [Math.floor((u * v) / 10), (u * v) % 10]));
  const n = a.length + b.length;
  // Diagonal k collects what is worth 10^k.
  const diagonals = new Array<number>(n).fill(0);
  cells.forEach((row, j) => row.forEach(([t, o], i) => {
    const place = a.length - 1 - i + (b.length - 1 - j);
    diagonals[place] += o;
    diagonals[place + 1] += t;
  }));
  const carried: number[] = [];
  let c = 0;
  for (let k = 0; k < n; k++) { const v = diagonals[k] + c; carried.push(v % 10); c = Math.floor(v / 10); }
  return { a, b, cells, diagonals, carried, product: x * y };
}

/* ------------------------------------------------------------------------------- the tablet */

/** The number on tablet YBC 7289: 1;24,51,10 in base sixty, as a whole number of 60⁻³. */
export const TABLET = 1 * 216000 + 24 * 3600 + 51 * 60 + 10;
export interface Sixties { whole: number; parts: number[] }
/** A whole number of 60^−k in sixties: 42;25,35 and so on. */
export function sixties(units: number, k: number): Sixties {
  const parts: number[] = [];
  let v = units;
  for (let i = 0; i < k; i++) { parts.unshift(v % 60); v = Math.floor(v / 60); }
  return { whole: v, parts };
}
export const textSixties = ({ whole, parts }: Sixties): string => { const p = parts.slice(); while (p.length && p[p.length - 1] === 0) p.pop(); return `${whole}${p.length ? `;${p.join(',')}` : ''}`; };
/** The best value with k sixtieth places, for √2 or for anything else. */
export const bestSixties = (x: number, k: number): number => Math.round(x * 60 ** k);
/** Every value the wedges could stand for when nothing marks the place. */
export const readings = (digits: readonly number[], from = -2, to = 2): { shift: number; value: number }[] =>
  Array.from({ length: to - from + 1 }, (_, i) => ({ shift: from + i, value: digits.reduce((s, d) => 60 * s + d, 0) * 60 ** (from + i) }));
