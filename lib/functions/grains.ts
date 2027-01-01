import { show } from './format';

/**
 * Rice on a chessboard. The number of a square goes in, a whole number of grains comes out, and the grains make a heap.
 * All counts are exact BigInts. Sizes follow from three assumptions: 25 mg a grain, 800 kg of loose rice to the cubic
 * metre, and heaps that are cones with sides at 30 degrees. Measured values for rice lie around these figures.
 */
export const GRAIN_KG = 25e-6;
export const LOOSE_RICE = 800;
export const REST_SLOPE = Math.tan(Math.PI / 6);
export const SQUARES = 64;

export type RuleId = 'double' | 'half-more' | 'triple' | 'add' | 'square' | 'fifth';
const big = (n: number) => BigInt(n);
/** The grains on square n, by each rule. Half as much again rarely stays whole, so it is rounded down. */
const RULES: Record<RuleId, (n: number) => bigint> = {
  double: (n) => big(2) ** big(n - 1),
  'half-more': (n) => big(3) ** big(n - 1) / big(2) ** big(n - 1),
  triple: (n) => big(3) ** big(n - 1),
  add: (n) => big(1 + HANDFUL * (n - 1)),
  square: (n) => big(n) ** big(2),
  fifth: (n) => big(n) ** big(5),
};
/** What the adding rule adds each time: 1,000 grains weigh 25 g */
export const HANDFUL = 1000;

export const grainsOn = (rule: RuleId, n: number): bigint => RULES[rule](n);

/** The grains on squares 1 to n together */
export function grainsUpTo(rule: RuleId, n: number): bigint {
  let sum = big(0);
  for (let k = 1; k <= n; k++) sum += RULES[rule](k);
  return sum;
}

/** The first square with more grains than `goal`, or null if the board ends before */
export function firstToPass(rule: RuleId, goal: bigint): number | null {
  for (let n = 1; n <= SQUARES; n++) if (RULES[rule](n) > goal) return n;
  return null;
}

/** The first square from which doubling stays ahead of a rule to the end of the board, or null */
export function doublingWins(rule: RuleId): number | null {
  let last = 0;
  for (let n = 1; n <= SQUARES; n++) if (RULES.double(n) <= RULES[rule](n)) last = n;
  return last === SQUARES ? null : last + 1;
}

/** How many doublings of a single grain make this many: the logarithm to base 2 */
export function doublings(grains: bigint): number {
  const digits = grains.toString(2);
  // Keep the 53 leading binary digits, which is all that a number can hold
  const kept = digits.slice(0, 53);
  return Math.log2(parseInt(kept, 2)) + digits.length - kept.length;
}

export const massOf = (grains: bigint) => Number(grains) * GRAIN_KG;
export const volumeOf = (grains: bigint) => massOf(grains) / LOOSE_RICE;
/** The foot of a heap reaches this far from its middle, in metres: V = π r² h / 3 with h = r × slope */
export const heapRadius = (grains: bigint) => Math.cbrt((3 * volumeOf(grains)) / (Math.PI * REST_SLOPE));
export const heapHeight = (grains: bigint) => heapRadius(grains) * REST_SLOPE;

/** Folds in the side of a heap: how many go round it, how deep, where they start, and how they wind downhill */
export const FOLDS: [count: number, depth: number, start: number, wind: number][] = [
  [2, 0.020, 0.4, 0.9], [3, 0.022, 2.1, -1.4], [5, 0.018, 4.0, 1.7], [8, 0.013, 1.2, -2.2], [13, 0.009, 5.1, 2.6], [21, 0.006, 3.3, -3.1],
];
/**
 * The height of the drawn heap as a share of its top, at a share `out` of the way to its foot. Each fold adds as much on
 * one side as it takes away on another, at every distance from the middle, so the heap holds exactly what its cone does.
 */
export function heapShape(out: number, angle: number, turn = 0): number {
  if (out >= 1) return 0;
  let folds = 0;
  for (const [count, depth, start, wind] of FOLDS) folds += depth * Math.cos(count * angle + start * (1 + turn) + wind * out);
  return 1 - out + 4 * out * (1 - out) * folds;
}

/** Things to compare with. Under a tonne it is the weight in kilograms that is compared, above that the height in metres. */
const WEIGHTS: [number, string][] = [
  [0.0005, 'a pinch of rice'], [0.012, 'a tablespoon of rice'], [0.2, 'a cup of rice'], [1, 'a bag of rice from a shop'], [25, 'a sack of rice'],
];
const HEIGHTS: [number, string][] = [
  [0.7, 'a table'], [2, 'a door'], [5.5, 'a house'], [20, 'a tall tree'], [56, 'the Leaning Tower of Pisa'], [146.6, 'the Great Pyramid'],
  [330, 'the Eiffel Tower'], [828, 'the Burj Khalifa'], [1345, 'Ben Nevis'], [3776, 'Mount Fuji'], [4478, 'the Matterhorn'], [6371e3, 'the distance to the middle of the Earth'],
];
/** About as much or as high as something familiar, or a few times that */
export function likeness(grains: bigint): string {
  const heavy = massOf(grains) < 200;
  const size = heavy ? massOf(grains) : heapHeight(grains);
  if (grains <= big(4)) return grains === big(1) ? 'about 7 mm long' : 'easy to count';
  if (grains <= big(10)) return 'a few grains';
  const list = heavy ? WEIGHTS : HEIGHTS;
  const [unit, name] = [...list].sort((a, b) => Math.abs(Math.log(size / a[0])) - Math.abs(Math.log(size / b[0]))).find(([v]) => size >= v * 0.87) ?? list[0];
  const times = size / unit;
  const as = name.startsWith('the distance') ? '' : 'as high as ';
  if (times < 1.15) return heavy ? `about ${name}` : `about ${as}${name}`;
  return `${times < 10 ? times.toFixed(1).replace(/\.0$/, '') : Math.round(times).toLocaleString('en-GB')} times ${heavy ? name : as + name}`;
}

/** World rice crop: 550 million tonnes milled in 2024/25, in kilograms (FAO Food Outlook, November 2025) */
const YEARLY_CROP = 550e9;
export const yearsOfCrop = (grains: bigint) => massOf(grains) / YEARLY_CROP;

export function lengthText(metres: number): string {
  if (metres < 0.01) return `${(metres * 1000).toFixed(1)} mm`;
  if (metres < 1) return `${(metres * 100).toFixed(metres < 0.1 ? 1 : 0)} cm`;
  if (metres < 1e4) return `${show(metres, metres < 10 ? 2 : 3).replace(/(\d)(\d{3})$/, '$1,$2')} m`;
  return `${Math.round(metres / 1000).toLocaleString('en-GB')} km`;
}
export function massText(kg: number): string {
  if (kg < 1) return `${show(kg * 1000, kg < 0.01 ? 2 : 3)} g`;
  if (kg < 1000) return `${show(kg, 3)} kg`;
  const t = kg / 1000;
  for (const [size, name] of [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']] as const) if (t >= size) return t / size < 1e6 ? `${Number((t / size).toPrecision(3)).toLocaleString('en-GB')} ${name} tonnes` : `${show(t, 3)} tonnes`;
  return `${Number(t.toPrecision(3)).toLocaleString('en-GB')} ${t === 1 ? 'tonne' : 'tonnes'}`;
}
