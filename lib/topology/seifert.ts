/**
 * Combinatorics of oriented knot diagrams: Seifert circles, the canonical
 * Seifert surface's Euler characteristic and genus, crossing signs and the
 * Alexander polynomial.
 *
 * Diagrams are described by planar diagram (PD) codes in the Knot Atlas
 * convention: the 2n edges of an n-crossing diagram are labelled 1..2n in
 * the order they are traversed, and each crossing X[i, j, k, l] lists its four
 * edges counterclockwise, starting from the incoming under-edge i (so k = i+1
 * is the outgoing under-edge, and j, l are the over-edges).
 */

export type PDCrossing = readonly [number, number, number, number];
export type PDCode = readonly PDCrossing[];

/** A crossing with its strands' directions made explicit. Edges are labels from 1..2n. */
export interface OrientedCrossing {
  underIn: number;
  underOut: number;
  overIn: number;
  overOut: number;
  /** +1 for a right-handed crossing, −1 for a left-handed one. */
  sign: 1 | -1;
}

/**
 * Reads the orientation of each crossing from a PD code. The over-strand runs
 * j → l when l follows j in the traversal, which in the counterclockwise
 * convention makes the crossing left-handed.
 */
export function orientPD(pd: PDCode): OrientedCrossing[] {
  const m = 2 * pd.length;
  const next = (e: number) => (e % m) + 1;
  return pd.map(([i, j, k, l]) => {
    if (next(i) !== k) throw new Error(`Crossing X[${i},${j},${k},${l}]: under-edges are not consecutive`);
    if (next(j) === l) return { underIn: i, underOut: k, overIn: j, overOut: l, sign: -1 };
    if (next(l) === j) return { underIn: i, underOut: k, overIn: l, overOut: j, sign: 1 };
    throw new Error(`Crossing X[${i},${j},${k},${l}]: over-edges are not consecutive`);
  });
}

/**
 * Oriented smoothing: at every crossing the incoming under-edge joins the
 * outgoing over-edge and the incoming over-edge joins the outgoing under-edge.
 * Returns the map edge → next edge along its Seifert circle.
 */
function smoothingSuccessor(crossings: readonly OrientedCrossing[]): Map<number, number> {
  const succ = new Map<number, number>();
  for (const c of crossings) {
    succ.set(c.underIn, c.overOut);
    succ.set(c.overIn, c.underOut);
  }
  return succ;
}

/**
 * The Seifert circles of the diagram, each as the cyclic list of edge labels
 * it runs along. Computed by smoothing every crossing along the orientation.
 * A crossingless diagram (the round unknot) has a single circle and no edges.
 */
export function seifertCircles(crossings: readonly OrientedCrossing[]): number[][] {
  if (crossings.length === 0) return [[]];
  const succ = smoothingSuccessor(crossings);
  const seen = new Set<number>();
  const circles: number[][] = [];
  for (let e = 1; e <= 2 * crossings.length; e++) {
    if (seen.has(e)) continue;
    const cycle: number[] = [];
    let cur = e;
    while (!seen.has(cur)) {
      seen.add(cur);
      cycle.push(cur);
      const nxt = succ.get(cur);
      if (nxt === undefined) throw new Error(`Edge ${cur} never enters a crossing`);
      cur = nxt;
    }
    circles.push(cycle);
  }
  return circles;
}

export interface SeifertInvariants {
  /** Crossings n. */
  crossings: number;
  /** Seifert circles s. */
  circles: number;
  /** Euler characteristic of the canonical surface, χ = s − n. */
  euler: number;
  /** Genus of the canonical surface of a knot, g = (n − s + 1)/2. */
  genus: number;
  /** Writhe of the diagram: the sum of crossing signs. */
  writhe: number;
}

/**
 * Invariants of the surface Seifert's algorithm builds from this diagram.
 * The surface has s disks and n bands, so χ = s − n; it has one boundary
 * circle (the knot), so χ = 1 − 2g.
 */
export function seifertInvariants(crossings: readonly OrientedCrossing[]): SeifertInvariants {
  const n = crossings.length;
  const s = seifertCircles(crossings).length;
  return {
    crossings: n,
    circles: s,
    euler: s - n,
    genus: (n - s + 1) / 2,
    writhe: crossings.reduce((sum, c) => sum + c.sign, 0),
  };
}

// ---------------------------------------------------------------------------
// Alexander polynomial
// ---------------------------------------------------------------------------

/** Integer polynomial in t, coefficients from the constant term up. */
type Poly = bigint[];

function trim(p: Poly): Poly {
  let end = p.length;
  while (end > 0 && p[end - 1] === BigInt(0)) end--;
  return p.slice(0, end);
}

function isZero(p: Poly): boolean {
  return trim(p).length === 0;
}

function add(a: Poly, b: Poly): Poly {
  const out: Poly = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    out.push((a[i] ?? BigInt(0)) + (b[i] ?? BigInt(0)));
  }
  return trim(out);
}

function neg(a: Poly): Poly {
  return a.map((c) => -c);
}

function mul(a: Poly, b: Poly): Poly {
  if (a.length === 0 || b.length === 0) return [];
  const out: Poly = new Array(a.length + b.length - 1).fill(BigInt(0));
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) out[i + j] += a[i] * b[j];
  }
  return trim(out);
}

/** Exact division in Z[t]; throws if the division leaves a remainder. */
function divExact(a: Poly, b: Poly): Poly {
  const num = trim(a.slice());
  const den = trim(b);
  if (den.length === 0) throw new Error('Division by zero polynomial');
  if (num.length < den.length) {
    if (num.length === 0) return [];
    throw new Error('Inexact polynomial division');
  }
  const q: Poly = new Array(num.length - den.length + 1).fill(BigInt(0));
  const lead = den[den.length - 1];
  for (let i = num.length - den.length; i >= 0; i--) {
    const top = num[i + den.length - 1];
    if (top % lead !== BigInt(0)) throw new Error('Inexact polynomial division');
    const c = top / lead;
    q[i] = c;
    for (let j = 0; j < den.length; j++) num[i + j] -= c * den[j];
  }
  if (!isZero(num)) throw new Error('Inexact polynomial division');
  return trim(q);
}

/** Determinant of a square matrix over Z[t] by fraction-free (Bareiss) elimination. */
function determinant(matrix: Poly[][]): Poly {
  const m = matrix.length;
  if (m === 0) return [BigInt(1)];
  const a = matrix.map((row) => row.map((p) => p.slice()));
  let sign = BigInt(1);
  let prev: Poly = [BigInt(1)];
  for (let k = 0; k < m - 1; k++) {
    if (isZero(a[k][k])) {
      let r = k + 1;
      while (r < m && isZero(a[r][k])) r++;
      if (r === m) return [];
      [a[k], a[r]] = [a[r], a[k]];
      sign = -sign;
    }
    for (let i = k + 1; i < m; i++) {
      for (let j = k + 1; j < m; j++) {
        a[i][j] = divExact(add(mul(a[i][j], a[k][k]), neg(mul(a[i][k], a[k][j]))), prev);
      }
    }
    prev = a[k][k];
  }
  return a[m - 1][m - 1].map((c) => c * sign);
}

/**
 * The Alexander polynomial Δ(t) of a knot diagram, from the Fox derivatives of
 * its Wirtinger presentation. Returned as integer coefficients from lowest to
 * highest degree, normalised so the lowest term is constant and Δ(1) = 1.
 * Because Δ(t) = Δ(1/t) up to a unit, the list reads the same both ways.
 */
export function alexanderPolynomial(crossings: readonly OrientedCrossing[]): number[] {
  const n = crossings.length;
  if (n <= 1) return [1];

  // Arcs: edges join across a crossing they pass over, and break where they pass under.
  const parent = Array.from({ length: 2 * n + 1 }, (_, i) => i);
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  for (const c of crossings) parent[find(c.overIn)] = find(c.overOut);
  const arcIndex = new Map<number, number>();
  for (let e = 1; e <= 2 * n; e++) {
    const root = find(e);
    if (!arcIndex.has(root)) arcIndex.set(root, arcIndex.size);
  }
  const arcs = arcIndex.size;
  const arcOf = (e: number) => arcIndex.get(find(e))!;

  const one = BigInt(1);
  const zero: Poly = [];
  const matrix: Poly[][] = crossings.map(() => Array.from({ length: arcs }, () => zero));
  crossings.forEach((c, row) => {
    const o = arcOf(c.overIn);
    const a = arcOf(c.underIn);
    const b = arcOf(c.underOut);
    // Wirtinger relation x_b = x_o^ε x_a x_o^(−ε); Fox derivatives, abelianised
    // and (for ε = −1) multiplied through by t.
    const entries: [number, Poly][] =
      c.sign === 1
        ? [[o, [one, -one]], [a, [BigInt(0), one]], [b, [-one]]]
        : [[o, [-one, one]], [a, [one]], [b, [BigInt(0), -one]]];
    for (const [col, p] of entries) matrix[row][col] = add(matrix[row][col], p);
  });

  // Any (n−1)×(n−1) minor of the n×n Alexander matrix gives Δ up to ±t^k.
  const minor = matrix.slice(0, n - 1).map((row) => row.slice(0, arcs - 1));
  let det = trim(determinant(minor));
  if (det.length === 0) return [0];
  let low = 0;
  while (det[low] === BigInt(0)) low++;
  det = det.slice(low);
  const atOne = det.reduce((s, c) => s + c, BigInt(0));
  const coeffs = det.map((c) => Number(atOne < BigInt(0) ? -c : c));
  return coeffs;
}

/** Half the span of Δ: a lower bound for the genus of the knot. */
export function alexanderGenusBound(delta: readonly number[]): number {
  return (delta.length - 1) / 2;
}

/** Formats Δ(t) symmetrically with the highest power first, e.g. "t − 1 + t⁻¹". */
export function formatAlexander(delta: readonly number[]): string {
  const sup = (k: number) =>
    String(k)
      .split('')
      .map((ch) => '⁰¹²³⁴⁵⁶⁷⁸⁹⁻'['0123456789-'.indexOf(ch)])
      .join('');
  const half = (delta.length - 1) / 2;
  let out = '';
  for (let i = delta.length - 1; i >= 0; i--) {
    const c = delta[i];
    if (c === 0) continue;
    const k = i - half;
    const mag = Math.abs(c);
    const power = k === 0 ? '' : k === 1 ? 't' : `t${sup(k)}`;
    const body = k === 0 ? String(mag) : mag === 1 ? power : `${mag}${power}`;
    if (out === '') out = c < 0 ? `−${body}` : body;
    else out += c < 0 ? ` − ${body}` : ` + ${body}`;
  }
  return out || '0';
}

// ---------------------------------------------------------------------------
// Reference table (Rolfsen numbering)
// ---------------------------------------------------------------------------

export interface KnotTableEntry {
  /** Rolfsen name, e.g. "5_2". */
  id: string;
  /** Display name, e.g. "5₂". */
  label: string;
  /** Common name, if any. */
  name?: string;
  /** Alexander polynomial, symmetric, normalised to Δ(1) = 1. */
  alexander: number[];
  /** Knot genus (the minimum over all Seifert surfaces). */
  genus: number;
}

/**
 * Prime knots through seven crossings, plus the two composites with at most
 * seven crossings. Alexander polynomials and genera from Rolfsen's table /
 * KnotInfo. Every knot here is alternating, so its genus is half the span of Δ.
 */
export const KNOT_TABLE: readonly KnotTableEntry[] = [
  { id: '0_1', label: '0₁', name: 'unknot', alexander: [1], genus: 0 },
  { id: '3_1', label: '3₁', name: 'trefoil', alexander: [1, -1, 1], genus: 1 },
  { id: '4_1', label: '4₁', name: 'figure-eight', alexander: [-1, 3, -1], genus: 1 },
  { id: '5_1', label: '5₁', name: 'cinquefoil', alexander: [1, -1, 1, -1, 1], genus: 2 },
  { id: '5_2', label: '5₂', name: 'three-twist knot', alexander: [2, -3, 2], genus: 1 },
  { id: '6_1', label: '6₁', name: 'stevedore', alexander: [-2, 5, -2], genus: 1 },
  { id: '6_2', label: '6₂', alexander: [-1, 3, -3, 3, -1], genus: 2 },
  { id: '6_3', label: '6₃', alexander: [1, -3, 5, -3, 1], genus: 2 },
  { id: '3_1#3_1', label: '3₁ # 3₁', name: 'granny or square knot', alexander: [1, -2, 3, -2, 1], genus: 2 },
  { id: '7_1', label: '7₁', name: 'septafoil', alexander: [1, -1, 1, -1, 1, -1, 1], genus: 3 },
  { id: '7_2', label: '7₂', alexander: [3, -5, 3], genus: 1 },
  { id: '7_3', label: '7₃', alexander: [2, -3, 3, -3, 2], genus: 2 },
  { id: '7_4', label: '7₄', alexander: [4, -7, 4], genus: 1 },
  { id: '7_5', label: '7₅', alexander: [2, -4, 5, -4, 2], genus: 2 },
  { id: '7_6', label: '7₆', alexander: [-1, 5, -7, 5, -1], genus: 2 },
  { id: '7_7', label: '7₇', alexander: [1, -5, 9, -5, 1], genus: 2 },
  { id: '3_1#4_1', label: '3₁ # 4₁', alexander: [-1, 4, -5, 4, -1], genus: 2 },
];

/** Table knots whose Alexander polynomial equals Δ. */
export function knotsWithAlexander(delta: readonly number[]): KnotTableEntry[] {
  return KNOT_TABLE.filter(
    (k) => k.alexander.length === delta.length && k.alexander.every((c, i) => c === delta[i]),
  );
}

/**
 * PD codes (Knot Atlas) of standard minimal diagrams, used to check the
 * algorithms against independent data.
 */
export const STANDARD_PD: Readonly<Record<string, PDCode>> = {
  '3_1': [[1, 4, 2, 5], [3, 6, 4, 1], [5, 2, 6, 3]],
  '4_1': [[4, 2, 5, 1], [8, 6, 1, 5], [6, 3, 7, 4], [2, 7, 3, 8]],
  '5_1': [[1, 6, 2, 7], [3, 8, 4, 9], [5, 10, 6, 1], [7, 2, 8, 3], [9, 4, 10, 5]],
  '5_2': [[1, 4, 2, 5], [3, 8, 4, 9], [5, 10, 6, 1], [9, 6, 10, 7], [7, 2, 8, 3]],
  '6_1': [[1, 4, 2, 5], [7, 10, 8, 11], [3, 9, 4, 8], [9, 3, 10, 2], [5, 12, 6, 1], [11, 6, 12, 7]],
  '6_2': [[1, 4, 2, 5], [5, 10, 6, 11], [3, 9, 4, 8], [9, 3, 10, 2], [7, 12, 8, 1], [11, 6, 12, 7]],
  '6_3': [[4, 2, 5, 1], [8, 4, 9, 3], [12, 9, 1, 10], [10, 5, 11, 6], [6, 11, 7, 12], [2, 8, 3, 7]],
};
