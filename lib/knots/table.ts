/**
 * The knot table: prime knots up to 12 crossings with their invariants, from KnotInfo (see the
 * header of ./data/knotinfo-10.ts for the source, date and citation). Knots up to 10 crossings load
 * with the page; the 2,728 knots with 11 and 12 crossings load on demand.
 *
 * Names follow KnotInfo: Rolfsen's numbering up to 10 crossings (3_1, 10_161, …), and the
 * Hoste–Thistlethwaite names beyond (11a_1 alternating, 11n_34 non-alternating, …).
 */
import { KNOTINFO_TO_10 } from './data/knotinfo-10';
import { type Diagram, type Quad, fromPD } from './diagram';
import { type Laurent, lp } from './poly';

export interface KnotRecord {
  name: string;
  crossings: number;
  pd: Quad[];
  braid: number[];
  dt: number[];
  /** Alexander polynomial, coefficients from t⁰, normalised so Δ(1) = 1. */
  alexander: number[];
  jones: Laurent;
  conway: number[];
  determinant: number;
  signature: number;
  genus: number;
  /** Unknotting number, or [low, high] when only bounds are known. */
  unknotting: number | [number, number];
  /** Smooth four-genus (0 means slice), or bounds. */
  fourGenus: number | [number, number];
  /** Hyperbolic volume; 0 for torus knots. */
  volume: number;
  symmetry: string;
  alternating: boolean;
  braidIndex: number;
  bridgeIndex: number;
  fibered: boolean;
  tau: number;
  rasmussen: number;
  /** KnotInfo's HOMFLY-PT vector, kept as text (only up to 10 crossings). */
  homfly: string | null;
}

const nums = (s: string, sep = ',') => (s === '' ? [] : s.split(sep).map(Number));

function range(s: string): number | [number, number] {
  if (s.startsWith('[')) {
    const [a, b] = s.slice(1, -1).split('-').map(Number);
    return [a, b];
  }
  return Number(s);
}

/** Parses one line of the bundled data (format in the data file's header). */
export function parseKnotLine(line: string): KnotRecord {
  const f = line.split('|');
  const [low, coeffs] = f[5].split(':');
  const name = f[0];
  return {
    name,
    crossings: Number(name.match(/^\d+/)![0]),
    pd: f[1] === '' ? [] : f[1].split(';').map((q) => nums(q) as unknown as Quad),
    braid: nums(f[2]),
    dt: nums(f[3]),
    alexander: nums(f[4]),
    jones: lp(Number(low), nums(coeffs)),
    conway: nums(f[6]),
    determinant: Number(f[7]),
    signature: Number(f[8]),
    genus: Number(f[9]),
    unknotting: f[10] === '' ? 0 : range(f[10]),
    fourGenus: range(f[11]),
    volume: Number(f[12] || 0),
    symmetry: f[13],
    alternating: f[14] === 'Y',
    braidIndex: Number(f[15]),
    bridgeIndex: Number(f[16]),
    fibered: f[17] === 'Y',
    tau: Number(f[18]),
    rasmussen: Number(f[19] || 0),
    homfly: f[20] || null,
  };
}

let small: KnotRecord[] | null = null;

/** Knots up to 10 crossings (250 of them, the unknot first). */
export function knotsTo10(): KnotRecord[] {
  if (!small) small = KNOTINFO_TO_10.map(parseKnotLine);
  return small;
}

let big: KnotRecord[] | null = null;

/** All knots up to 12 crossings (2,978 including the unknot); loads the larger file on first use. */
export async function knotsTo12(): Promise<KnotRecord[]> {
  if (!big) {
    const { KNOTINFO_11_12 } = await import('./data/knotinfo-12');
    big = [...knotsTo10(), ...KNOTINFO_11_12.map(parseKnotLine)];
  }
  return big;
}

export function findKnot(name: string): KnotRecord | undefined {
  return knotsTo10().find((k) => k.name === name) ?? big?.find((k) => k.name === name);
}

/** The diagram of a table knot, from its PD code. */
export function diagramOf(k: KnotRecord): Diagram {
  return k.pd.length ? fromPD(k.pd) : { x: [], sign: [], loops: 1 };
}

/** Display name with a subscript, e.g. "10₁₆₁", "11n₃₄". */
export function prettyName(name: string): string {
  const SUB = '₀₁₂₃₄₅₆₇₈₉';
  const m = name.match(/^(\d+)([an]?)_(\d+)$/);
  if (!m) return name;
  return `${m[1]}${m[2]}${m[3].split('').map((c) => SUB[Number(c)]).join('')}`;
}

/** Counts of prime knots by crossing number, in the table. */
export function countsByCrossings(knots: readonly KnotRecord[]): Map<number, number> {
  const m = new Map<number, number>();
  for (const k of knots) if (k.crossings > 0) m.set(k.crossings, (m.get(k.crossings) ?? 0) + 1);
  return m;
}

/**
 * Counts of prime knots with n crossings for n = 3 … 19, a knot and its mirror image counted once,
 * from Hoste, Thistlethwaite and Weeks, "The first 1,701,936 knots", Math. Intelligencer 20 (1998)
 * (up to 16; their total includes the unknot) and B. A. Burton, "The next 350 million knots", SoCG 2020
 * (17–19). OEIS A002863.
 */
export const PRIME_KNOT_COUNTS: readonly [number, number][] = [
  [3, 1],
  [4, 1],
  [5, 2],
  [6, 3],
  [7, 7],
  [8, 21],
  [9, 49],
  [10, 165],
  [11, 552],
  [12, 2176],
  [13, 9988],
  [14, 46972],
  [15, 253293],
  [16, 1388705],
  [17, 8053393],
  [18, 48266466],
  [19, 294130458],
];
