/**
 * Two-coloured cords between pegs on a round loom: every group joined by one colour, the best ways to string
 * the cords, why six pegs always fail, and the order in which cords of equal length pass over and under each other.
 */
import { blankColouring, edgeIndex, pentagonColouring, type Colouring } from './colouring';
import { paleyColouring } from './constructions';

/** How many pegs must be joined by one colour */
export type Goal = 3 | 4;

/** R(3,3) and R(4,4): from this many pegs on, every stringing holds such a group */
export const FORCED: Record<Goal, number> = { 3: 6, 4: 18 };

interface Group {
  pegs: number[];
  colour: number;
}

/** Visit every group of `size` pegs out of n, in order, until `visit` returns true */
export function eachGroup(n: number, size: Goal, visit: (pegs: number[]) => boolean | void): void {
  const pegs: number[] = [];
  const more = (from: number): boolean => {
    if (pegs.length === size) return visit([...pegs]) === true;
    for (let v = from; v <= n - (size - pegs.length); v++) {
      pegs.push(v);
      const done = more(v + 1);
      pegs.pop();
      if (done) return true;
    }
    return false;
  };
  more(0);
}

/** The colour that joins all of these pegs, or null if they see both */
export function oneColour(n: number, colouring: Colouring, pegs: readonly number[]): number | null {
  const colour = colouring[edgeIndex(n, pegs[0], pegs[1])];
  for (let i = 0; i < pegs.length; i++) {
    for (let j = i + 1; j < pegs.length; j++) if (colouring[edgeIndex(n, pegs[i], pegs[j])] !== colour) return null;
  }
  return colour;
}

/** Every group of `size` pegs joined by one colour */
export function oneColourGroups(n: number, colouring: Colouring, size: Goal): Group[] {
  const found: Group[] = [];
  eachGroup(n, size, (pegs) => {
    const colour = oneColour(n, colouring, pegs);
    if (colour !== null) found.push({ pegs, colour });
  });
  return found;
}

/** The cords among the first `few` of n pegs */
function fewerPegs(n: number, colouring: Colouring, few: number): Colouring {
  const out = blankColouring(few);
  for (let a = 0; a < few; a++) for (let b = a + 1; b < few; b++) out[edgeIndex(few, a, b)] = colouring[edgeIndex(n, a, b)];
  return out;
}

/** A stringing with no group of `goal` pegs joined by one colour, or null where there is none */
export function goodStringing(n: number, goal: Goal): Colouring | null {
  if (n >= FORCED[goal]) return null;
  return goal === 3 ? fewerPegs(5, pentagonColouring(), n) : fewerPegs(17, paleyColouring(), n);
}

/** Paley's weave with an eighteenth peg, whose cord to peg v has the colour of bit v of `choice` */
export function eighteenth(choice: number): Colouring {
  const seventeen = paleyColouring();
  const out = blankColouring(18);
  for (let a = 0; a < 17; a++) {
    for (let b = a + 1; b < 17; b++) out[edgeIndex(18, a, b)] = seventeen[edgeIndex(17, a, b)];
    out[edgeIndex(18, a, 17)] = (choice >> a) & 1;
  }
  return out;
}

interface Reason {
  peg: number;
  /** Three cords of this colour leave the peg, and these are their far ends */
  colour: number;
  three: [number, number, number];
  /** Two of the three joined by the same colour. Without them, the three are joined by the other colour. */
  closing: [number, number] | null;
}

/** Why a triangle of one colour cannot be avoided, told from one peg. It needs at least six pegs. */
export function reasonFrom(peg: number, n: number, colouring: Colouring): Reason {
  const ends: [number[], number[]] = [[], []];
  for (let v = 0; v < n; v++) if (v !== peg) ends[colouring[edgeIndex(n, peg, v)]].push(v);
  const colour = ends[0].length >= 3 ? 0 : 1;
  if (ends[colour].length < 3) throw new Error(`With ${n} pegs no three cords need share a colour`);
  const three = ends[colour].slice(0, 3) as [number, number, number];
  const [a, b, c] = three;
  const closing = ([[a, b], [a, c], [b, c]] as [number, number][]).find(([u, v]) => colouring[edgeIndex(n, u, v)] === colour) ?? null;
  return { peg, colour, three, closing };
}

/** How many pegs apart two pegs are, the shorter way round */
export const apart = (n: number, a: number, b: number): number => {
  const d = Math.abs(a - b) % n;
  return Math.min(d, n - d);
};

/** The peg a cord starts from, so that going on by `apart` reaches the other end */
export const startOf = (n: number, a: number, b: number): number => ((b - a + n) % n === apart(n, a, b) ? a : b);

interface Crossing {
  /** The other cord starts this many pegs further on, or back if negative */
  shift: number;
  /** How far along the cord, from 0 at its start to 1, when the pegs stand evenly */
  at: number;
  over: boolean;
}

/**
 * The cords joining pegs d apart make a star polygon. These are the places where one of them meets the others,
 * in order from its start. It passes over and under by turns, and so does every other cord of the star.
 * Cords through the middle (2d = n) all meet in one place, so they have no such order.
 */
export function crossings(n: number, d: number): Crossing[] {
  const out: Crossing[] = [];
  if (2 * d >= n) return out;
  const half = Math.sin((Math.PI * d) / n), near = Math.cos((Math.PI * d) / n);
  for (let shift = 1 - d; shift < d; shift++) {
    if (shift === 0) continue;
    const at = 0.5 + (near * Math.tan((Math.PI * shift) / n)) / (2 * half);
    out.push({ shift, at, over: out.length % 2 === 0 });
  }
  return out;
}
