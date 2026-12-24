/**
 * Two finite steps from the argument that five colors are not enough (OpenAI, "The Euclidean plane is not
 * five-colorable", 2026, section 8), small enough to check by trying everything.
 */
import { spindlePoints } from './constructions';

/** The palette with number i holds colors i and i + 2, counted round a cycle of five. */
export const paletteOf = (i: number): [number, number] => [i % 5, (i + 2) % 5];
const share = (a: number, b: number): boolean => paletteOf(a).some((c) => paletteOf(b).includes(c));

export interface WordCheck {
  /** Positions j where palettes j and j + 1 share a color, which the rule forbids. */
  neighbors: number[];
  /** Positions j < 3 where palettes j and j + 3 share none, though they must share one. */
  opposites: number[];
}
export const checkWord = (word: readonly number[]): WordCheck => ({
  neighbors: word.map((_, j) => j).filter((j) => share(word[j], word[(j + 1) % 6])),
  opposites: [0, 1, 2].filter((j) => !share(word[j], word[j + 3])),
});

/** Every word of six palettes, sorted by how many of the nine conditions it breaks. */
export function surveyWords(): { total: number; neighborsFine: number; perfect: number; fewest: number } {
  let neighborsFine = 0;
  let perfect = 0;
  let fewest = 9;
  for (let w = 0; w < 5 ** 6; w++) {
    const word = Array.from({ length: 6 }, (_, j) => Math.floor(w / 5 ** j) % 5);
    const { neighbors, opposites } = checkWord(word);
    if (!neighbors.length) neighborsFine++;
    if (!neighbors.length && !opposites.length) perfect++;
    fewest = Math.min(fewest, neighbors.length + opposites.length);
  }
  return { total: 5 ** 6, neighborsFine, perfect, fewest };
}

/* ------------------------------------------------------ six alternating sectors */

/**
 * Around a center, the unit circle is split into six equal arcs that alternate between two colors, D and E. A point
 * z at distance below 2 has two points of the circle one step away. When they lie in arcs of different colors, z can
 * be neither D nor E. Positive where that happens; zero on the border.
 */
export function squeezed(x: number, y: number): number {
  const l = x * x + y * y;
  return l ** 3 * (1 - l / 4) * (l - 1) ** 2 - y * y * (3 * x * x - y * y) ** 2;
}
/** The same test done directly from the two points on the circle: true when they lie in arcs of different colors. */
export function seesBoth(x: number, y: number): boolean {
  const r = Math.hypot(x, y);
  if (r === 0 || r >= 2) return false;
  const mid = Math.atan2(y, x);
  const open = Math.acos(r / 2);
  return Math.sin(3 * (mid + open)) * Math.sin(3 * (mid - open)) < 0;
}

/** Where the paper puts a Moser spindle, corner by corner, all inside the squeezed region: z = turn · (corner + shift). */
export const PLACEMENT = { turn: [35 / 37, 12 / 37] as const, shift: [-290 / 250, 149 / 250] as const };
const BASE: readonly (readonly [number, number])[] = spindlePoints().map((p) => [p.x.value, p.y.value] as const);
export const spindleAt = (dx: number, dy: number, angle: number): [number, number][] => {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return BASE.map(([x, y]) => [dx + c * x - s * y, dy + s * x + c * y]);
};
/** The paper's placement as a move and a turn. */
export const PAPER_PLACEMENT = (() => {
  const [a, b] = PLACEMENT.turn;
  const [p, q] = PLACEMENT.shift;
  return { dx: a * p - b * q, dy: a * q + b * p, angle: Math.atan2(b, a) };
})();
