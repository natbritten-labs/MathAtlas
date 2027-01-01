import { yValues, realRoots } from '@/lib/bsd/curve';
import { getEntry } from '@/lib/bsd/catalogue';
import { HILL_STEPS } from '@/lib/bsd/hills';
import { shoreCubic, standsAt, type Place } from '@/lib/bsd/coast';

/** Coasts stand side by side, this far apart. Across is the picture's x, and the sea is towards +z. */
export const APART = 10.4;
/** The stretch of each coast that is worked out on a plan, from the back to the front */
const PLAN = { back: -7.4, front: 3.2 };
/** Half the width of the land. Its two flanks are scenery: only the front is the curve. */
const HALF = 4.75;
/** Where the hills stand: the foot, the crest, and half their width */
export const HILL = { foot: -4.1, crest: -8.4, half: 3.85 };
/** The height of a hill for one unit of the logarithm. It is the same for all in any one picture, and smaller where a tall range fills the view. */
export const TALLNESS = { shore: [0.53, 0.53, 0.38, 0.30], hills: 0.80 };

export interface Shore {
  label: string;
  rank: number;
  /** How the curve is stretched: depth for one unit of x, width for one unit of Y, and the x that stands at z = 0 */
  deep: number;
  wide: number;
  middle: number;
}
export const SHORES: Shore[] = [
  { label: '11a1', rank: 0, deep: 0.21, wide: 0.066, middle: 2.3 },
  { label: '37a1', rank: 1, deep: 1.42, wide: 1.42, middle: -0.42 },
  { label: '389a1', rank: 2, deep: 0.92, wide: 0.72, middle: -0.95 },
  { label: '5077a1', rank: 3, deep: 0.50, wide: 0.31, middle: -1.0 },
];

export interface Spot { x: number; z: number }
const toPlan = (s: Shore, x: number, y: number): Spot => ({ x: y * s.wide, z: -(x - s.middle) * s.deep });
/** Where a lamp stands, measured from the middle of its own coast */
export const spotOf = (s: Shore, P: Place): Spot => { const { x, y } = standsAt(getEntry(s.label).curve, P); return toPlan(s, x, y); };
/** Lamps further off than this stand beyond the edge of the picture */
export const inPicture = ({ x, z }: Spot) => Math.abs(x) < HALF - 0.1 && z > PLAN.back;

/** The land is where Y² is less than the cubic */
export function onLand(s: Shore, { x, z }: Spot): boolean {
  const [a, b, c, d] = shoreCubic(getEntry(s.label).curve);
  const u = s.middle - z / s.deep;
  return (x / s.wide) ** 2 < ((a * u + b) * u + c) * u + d;
}

/** The shoreline as short straight pieces, four numbers each: the island, if there is one, and the coast out to the flanks */
export const PIECES = 420;
export function shoreline(s: Shore): Float32Array {
  const E = getEntry(s.label).curve;
  const roots = realRoots(E);
  const over = (x: number) => { const y = yValues(E, x); return y.length ? y[y.length - 1] + (E.a1 * x + E.a3) / 2 : 0; };
  const lines: Spot[][] = [];
  if (roots.length === 3) {
    const [a, b] = roots;
    const half = Array.from({ length: 81 }, (_, i) => { const x = a + ((b - a) * (1 - Math.cos((Math.PI * i) / 80))) / 2; return { x, y: i % 80 ? over(x) : 0 }; });
    lines.push([...half, ...half.slice(0, -1).reverse().map(({ x, y }) => ({ x, y: -y }))].map(({ x, y }) => toPlan(s, x, y)));
  }
  const last = roots[roots.length - 1];
  let end = last + 1;
  while (over(end) * s.wide < HALF + 1.5) end += 0.1 / s.deep;
  const count = (PIECES - (lines.length ? 160 : 0)) / 2;
  const arm = Array.from({ length: count + 1 }, (_, i) => { const x = last + (end - last) * (i / count) ** 2; return { x, y: i ? over(x) : 0 }; });
  lines.push([...arm.slice(1).reverse().map(({ x, y }) => ({ x, y: -y })), ...arm].map(({ x, y }) => toPlan(s, x, y)));
  const data = new Float32Array(PIECES * 4);
  let k = 0;
  for (const line of lines) for (let i = 1; i < line.length; i++) data.set([line[i - 1].x, line[i - 1].z, line[i].x, line[i].z], 4 * k++);
  return data;
}
/** Constants for the shaders */
export const PLACE_GLSL = /* glsl */ `
  const float APART = ${APART.toFixed(3)};
  const float BACK = ${PLAN.back.toFixed(3)};
  const float FRONT = ${PLAN.front.toFixed(3)};
  const float HALF = ${HALF.toFixed(3)};
  const float FOOT = ${HILL.foot.toFixed(3)};
  const float CREST = ${HILL.crest.toFixed(3)};
  const float SPAN = ${HILL.half.toFixed(3)};
  const float STEPS = ${HILL_STEPS.toFixed(1)};
`;
