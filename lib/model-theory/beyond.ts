/**
 * The order of a countable world in which every true first-order sentence about the whole numbers is true,
 * and which has a number c larger than each of 0, 1, 2, …
 *
 * It begins with the ordinary numbers. After them come chains that are endless both ways, ordered like the
 * fractions. Each chain named here holds a multiple of c or of c × c, rounded down. Which of two such numbers
 * is larger is the same in every such world, because one of the true sentences settles it.
 */
export interface Chain {
  /** 1 for multiples of c, 2 for multiples of c × c */
  power: 1 | 2;
  /** The multiple, as a fraction in lowest terms */
  top: number;
  bottom: number;
}
/** A number of that world: `step` ones after the number that names its chain, or after 0 in the first row */
export interface Place { chain: Chain | null; step: number }

export const chainOf = (top: number, bottom = 1, power: 1 | 2 = 1): Chain => ({ power, top, bottom });
const C = chainOf(1);
export const sameChain = (a: Chain | null, b: Chain | null) => compareChains(a, b) === 0;

/** Negative when every number of `a` comes before every number of `b` */
export function compareChains(a: Chain | null, b: Chain | null): number {
  if (!a || !b) return Number(Boolean(a)) - Number(Boolean(b));
  return a.power - b.power || a.top * b.bottom - b.top * a.bottom;
}
export const comparePlaces = (a: Place, b: Place) => compareChains(a.chain, b.chain) || a.step - b.step;

/** The fraction with the smallest denominator strictly between a/b and c/d, and the turns that lead to it in the tree of all fractions */
function simplestBetween([a, b]: [number, number], [c, d]: [number, number]): [number, number] {
  let [p, q, r, s] = [0, 1, 1, 0];
  for (;;) {
    const [m, n] = [p + r, q + s];
    if (m * b <= a * n) [p, q] = [m, n];
    else if (m * d >= c * n) [r, s] = [m, n];
    else return [m, n];
  }
}

/** A chain strictly between two others, and so endlessly far from both. There always is one. */
export function chainBetween(one: Chain | null, other: Chain | null): Chain | null {
  const order = compareChains(one, other);
  if (order === 0) return null;
  const [low, high] = order < 0 ? [one, other!] : [other, one!];
  const from: [number, number] = low?.power === high.power ? [low.top, low.bottom] : [0, 1];
  const [top, bottom] = simplestBetween(from, [high.top, high.bottom]);
  return { power: high.power, top, bottom };
}

/** Where a positive fraction stands in the Stern–Brocot tree: how deep, and how far across from 0 to 1. Every fraction stands there once, in its order. */
function treePlace(top: number, bottom: number) {
  let [p, q, r, s] = [0, 1, 1, 0];
  let [across, half, depth] = [0.5, 0.25, 1];
  for (;;) {
    const [m, n] = [p + r, q + s];
    const side = top * n - m * bottom;
    if (side === 0) return { across, depth };
    if (side > 0) { [p, q] = [m, n]; across += half; } else { [r, s] = [m, n]; across -= half; }
    half /= 2;
    depth++;
  }
}

/** The part of the veil that holds the multiples of c. Those of c × c come after all of them. */
const SHARE = { 1: [0, 0.84], 2: [0.87, 1] } as const;
/** Where a chain is drawn: from 0 to 1 in the order of the chains, and how many chains were drawn before one came between */
export function chainPlace(chain: Chain) {
  const { across, depth } = treePlace(chain.top, chain.bottom);
  const [from, to] = SHARE[chain.power];
  return { across: from + (to - from) * across, depth: depth + (chain.power === 2 ? 2 : 0) };
}

/** The chains that are drawn: every fraction down to some depth of the tree, as a multiple of c, and a few of c × c */
export function drawnChains(depth: number): Chain[] {
  const list: Chain[] = [];
  const grow = (power: 1 | 2, left: number, p: number, q: number, r: number, s: number) => {
    if (left === 0) return;
    const [m, n] = [p + r, q + s];
    grow(power, left - 1, p, q, m, n);
    list.push({ power, top: m, bottom: n });
    grow(power, left - 1, m, n, r, s);
  };
  grow(1, depth, 0, 1, 1, 0);
  grow(2, Math.max(2, depth - 2), 0, 1, 1, 0);
  return list;
}

/** The smallest ordinary number that is larger than each of 0, 1, 2, …, when that many are asked for */
export const meets = (demands: number) => Math.max(0, Math.floor(demands));

const coefficient = ({ power, top, bottom }: Chain) => `${top === 1 ? '' : top}c${power === 2 ? '²' : ''}${bottom === 1 ? '' : `/${bottom}`}`;
/** The name of a number, such as 17, c + 3 or 3c/2 − 1. Anything divided is rounded down. */
export function nameOf({ chain, step }: Place): string {
  if (!chain) return step.toLocaleString('en-GB');
  return coefficient(chain) + (step ? ` ${step > 0 ? '+' : '−'} ${Math.abs(step)}` : '');
}

export const PLACES = {
  c: { chain: C, step: 0 },
  next: { chain: C, step: 1 },
  double: { chain: chainOf(2), step: 0 },
  square: { chain: chainOf(1, 1, 2), step: 0 },
  half: { chain: chainOf(1, 2), step: 0 },
} satisfies Record<string, Place>;

export function isPrime(n: number): boolean {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
}
