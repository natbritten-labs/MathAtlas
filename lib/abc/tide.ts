/**
 * Every sum a + b = c as a rock in the sea, for the opening picture of the module.
 *
 * A rock is as tall as the quality of its triple, log c / log rad(abc), and the sea stands at 1 to
 * begin with, where c equals the product of its different primes. Its place follows from the numbers
 * too: log c is how far out it stands, and the share of b in the product is how far to the left.
 */
import { ONE, gcd, gcdNumber, ln } from './bigint';
import { buildRadTables, findHits, type RadTables } from './hits';
import { rad } from './radical';
import { RECORD_TRIPLES } from './records';
import { analyseTriple, type TripleAnalysis } from './triple';

export interface Rock {
  a: bigint;
  b: bigint;
  c: bigint;
  /** The product of the different primes in a, b and c */
  rad: bigint;
  quality: number;
  /** log₁₀ c */
  reach: number;
  /** From 0 to 1: the share of the product, by logarithms, that the primes of a and c bring. The primes of b bring the rest. */
  bearing: number;
}

/** Every hit with c below this is drawn */
export const SEARCHED = 1_000_000;

const bearingOf = (radB: number, product: number) => 1 - radB / product;

function toRock(a: bigint, b: bigint, c: bigint, radB: bigint, product: bigint): Rock {
  const whole = ln(product);
  return { a, b, c, rad: product, quality: ln(c) / whole, reach: ln(c) / Math.LN10, bearing: bearingOf(ln(radB), whole) };
}

/**
 * The rocks that stand above the sea at 1: every hit with c below a million, found by searching, and
 * the known triples of quality above 1.4 from Leiden’s list. A triple in both is kept once. Tallest first.
 */
function archipelago(tables: RadTables): Rock[] {
  const rocks = findHits(SEARCHED - 1, 1, tables).map((h) => toRock(BigInt(h.a), BigInt(h.b), BigInt(h.c), BigInt(tables.rad[h.b]), BigInt(h.rad)));
  for (const r of RECORD_TRIPLES) {
    if (r.c < BigInt(SEARCHED)) continue;
    const [a, b] = r.a < r.b ? [r.a, r.b] : [r.b, r.a];
    rocks.push(toRock(a, b, r.c, rad(b)!, r.rad));
  }
  return rocks.sort((p, q) => q.quality - p.quality);
}

/** How many of these rocks a sea at this level leaves dry. They have to be sorted, tallest first. */
export function dryAbove(rocks: readonly Rock[], level: number): number {
  let low = 0;
  let high = rocks.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (rocks[middle].quality > level) low = middle + 1;
    else high = middle;
  }
  return low;
}

/** The small sums are all drawn, up to this c */
const ALL_TO = 40;

/**
 * Ordinary sums, which stay under water. First every coprime sum with c up to 40 that is not a hit.
 * Then a sample of larger ones up to a million: the map is divided into squares, sums are tried in a
 * fixed order, and the first to fall in an empty square is kept. So they cover the sea floor evenly,
 * which ordinary sums picked at random would not do.
 */
function ordinarySums(radical: Uint32Array): Rock[] {
  const [across, along] = [46, 84];
  const rocks: Rock[] = [];
  const taken = new Set<number>();
  const consider = (a: number, c: number, always: boolean) => {
    const b = c - a;
    if (gcdNumber(a, c) !== 1) return;
    const product = radical[a] * radical[b] * radical[c];
    if (product <= c) return;
    const square = Math.floor(bearingOf(Math.log(radical[b]), Math.log(product)) * across) + across * Math.floor((Math.log(c) / Math.log(SEARCHED)) * along);
    if (!always && taken.has(square)) return;
    taken.add(square);
    // The product can be too long for an ordinary number, so it is multiplied again exactly
    const [ra, rb, rc] = [a, b, c].map((n) => BigInt(radical[n]));
    rocks.push(toRock(BigInt(a), BigInt(b), BigInt(c), rb, ra * rb * rc));
  };
  for (let c = 2; c <= ALL_TO; c++) for (let a = 1; 2 * a <= c; a++) consider(a, c, true);
  for (let i = 1; i <= 160_000; i++) {
    // Two steady steps round the circle that never line up (Roberts’s sequence)
    const [u, v] = [(i * 0.7548776662) % 1, (i * 0.569840291) % 1];
    const c = Math.floor(ALL_TO * Math.pow(SEARCHED / ALL_TO, u));
    consider(Math.max(1, Math.floor(Math.pow(c / 2, v))), c, false);
  }
  return rocks;
}

/** All the rocks of the picture: those above the sea at 1, and the ordinary ones under it */
export function survey(): { hits: Rock[]; ordinary: Rock[] } {
  const tables = buildRadTables(SEARCHED);
  return { hits: archipelago(tables), ordinary: ordinarySums(tables.rad) };
}

/** What a visitor’s own sum makes: a rock, or the factor that a and b share, or nothing if it is too hard to factorise */
export function rockFrom(a: bigint, b: bigint): { rock: Rock; sum: TripleAnalysis } | { shared: bigint } | null {
  if (a > b) [a, b] = [b, a];
  const shared = gcd(a, b);
  if (shared !== ONE) return { shared };
  const sum = analyseTriple(a, b);
  if (!sum.complete) return null;
  return { rock: toRock(a, b, sum.c, rad(b)!, sum.rad), sum };
}
