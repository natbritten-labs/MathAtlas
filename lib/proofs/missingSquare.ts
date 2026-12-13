/**
 * The missing-square puzzle (Curry's triangle), drawn and measured exactly.
 *
 * Two right triangles, a × b and c × d (base × height), and some filler are arranged inside a
 * (a + c) × (b + d) frame in two ways. In figure A the a × b triangle sits at the left and the
 * c × d triangle on top of a c × b block of filler; in figure B the c × d triangle sits at the
 * left and the a × b triangle on top of an a × d block. Both outlines look like one triangle of
 * width a + c and height b + d, but the "hypotenuse" bends at the corner where the two triangles
 * meet, because their slopes b/a and d/c differ. The filler blocks hold cb and ad unit squares,
 * and they differ by |cb − ad|.
 *
 * Areas are computed exactly with the shoelace formula on integer coordinates (doubled, so they
 * stay integers).
 */

export type Point = readonly [number, number];

interface Fraction {
  num: number;
  den: number;
}

const gcd = (x: number, y: number): number => (y === 0 ? Math.abs(x) : gcd(y, x % y));

function fraction(num: number, den: number): Fraction {
  const g = gcd(num, den) || 1;
  const s = den < 0 ? -1 : 1;
  return { num: (s * num) / g, den: (s * den) / g };
}

/** Twice the signed area of a polygon (shoelace), an integer for integer vertices. */
export function doubledArea(poly: readonly Point[]): number {
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % poly.length];
    s += x1 * y2 - x2 * y1;
  }
  return Math.abs(s);
}

export interface Figure {
  /** The lower-left triangle (on the base), as three corners. */
  first: Point[];
  /** The upper-right triangle, on top of the filler block. */
  second: Point[];
  /** The filler block under the second triangle, as [x, y, width, height]. */
  block: [number, number, number, number];
  /** The bent "hypotenuse": origin, bend, top corner. */
  path: [Point, Point, Point];
  /** Twice the area enclosed by the outline (pieces plus any hole). */
  doubledOutline: number;
}

export interface Puzzle {
  a: number;
  b: number;
  c: number;
  d: number;
  width: number;
  height: number;
  figureA: Figure;
  figureB: Figure;
  slopeFirst: Fraction;
  slopeSecond: Fraction;
  slopeTrue: Fraction;
  /** Twice the area of the true triangle with legs a + c and b + d. */
  doubledTriangle: number;
  /** Unit squares in the two filler blocks. */
  fillerA: number;
  fillerB: number;
  /** Twice the area of the thin sliver between each bent path and the straight diagonal. */
  doubledSliverA: number;
  doubledSliverB: number;
}

function figure(w1: number, h1: number, w2: number, h2: number): Figure {
  const width = w1 + w2;
  const height = h1 + h2;
  const first: Point[] = [
    [0, 0],
    [w1, 0],
    [w1, h1],
  ];
  const second: Point[] = [
    [w1, h1],
    [width, h1],
    [width, height],
  ];
  const outline: Point[] = [
    [0, 0],
    [width, 0],
    [width, height],
    [w1, h1],
  ];
  return { first, second, block: [w1, 0, w2, h1], path: [[0, 0], [w1, h1], [width, height]], doubledOutline: doubledArea(outline) };
}

/** Build the two arrangements of an a × b and a c × d triangle. */
export function buildPuzzle(a: number, b: number, c: number, d: number): Puzzle {
  const width = a + c;
  const height = b + d;
  const figureA = figure(a, b, c, d);
  const figureB = figure(c, d, a, b);
  const sliver = (bend: Point) => doubledArea([[0, 0], bend, [width, height]]);
  return {
    a,
    b,
    c,
    d,
    width,
    height,
    figureA,
    figureB,
    slopeFirst: fraction(b, a),
    slopeSecond: fraction(d, c),
    slopeTrue: fraction(height, width),
    doubledTriangle: width * height,
    fillerA: c * b,
    fillerB: a * d,
    doubledSliverA: sliver([a, b]),
    doubledSliverB: sliver([c, d]),
  };
}

/** Curry's original: an 8 × 3 and a 5 × 2 triangle in a 13 × 5 frame. */
export const CURRY = buildPuzzle(8, 3, 5, 2);

/**
 * Curry's two L-shaped pieces, as unit cells [column, row] relative to the filler block's lower
 * left corner. The same two shapes, moved but not turned, fill the 5 × 3 block of figure A and
 * all but one cell of the 8 × 2 block of figure B.
 */
export const CURRY_PIECES = {
  /** Eight cells: a row of five with three above its left end. */
  long: {
    cells: [
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
      [0, 1],
      [1, 1],
      [2, 1],
    ] as Point[],
    offsetA: [0, 0] as Point,
    offsetB: [0, 0] as Point,
  },
  /** Seven cells: a row of five with two below its right end. */
  short: {
    cells: [
      [3, 0],
      [4, 0],
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
      [4, 1],
    ] as Point[],
    offsetA: [0, 1] as Point,
    offsetB: [3, 0] as Point,
  },
};

/** The cells a piece covers in one figure's filler block. */
export function placedCells(piece: { cells: Point[] }, offset: Point): Point[] {
  return piece.cells.map(([x, y]) => [x + offset[0], y + offset[1]] as Point);
}

/**
 * The arrangement whose outline encloses more: the one whose bend lies above the true diagonal.
 * In Curry's puzzle that is B (33 against 32); with the two triangles' slopes the other way round
 * it is A.
 */
export function largerFigure(p: Puzzle): 'A' | 'B' {
  return p.figureB.doubledOutline > p.figureA.doubledOutline ? 'B' : 'A';
}

/** Consecutive Fibonacci numbers F(k) with F(1) = F(2) = 1. */
export function fibonacci(k: number): number {
  let [x, y] = [0, 1];
  for (let i = 0; i < k; i++) [x, y] = [y, x + y];
  return x;
}

/**
 * The Fibonacci family the puzzle belongs to: triangles F(k) × F(k−2) and F(k−1) × F(k−3).
 * Curry's is k = 6 (8 × 3 and 5 × 2). The filler counts always differ by exactly one square.
 */
export function fibonacciPuzzle(k: number): Puzzle {
  return buildPuzzle(fibonacci(k), fibonacci(k - 2), fibonacci(k - 1), fibonacci(k - 3));
}
