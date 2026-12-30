/**
 * The gyroid itself, and the two networks of tunnels it separates.
 *
 * sin x cos y + sin y cos z + sin z cos x = 0 is close to the gyroid but not minimal: its mean
 * curvature reaches 0.03. Five more waves with the same symmetry bring that below 0.0001. Their
 * sizes come from least squares on the mean curvature. The surface repeats every 2π.
 */
export type Point = [number, number, number];

export const GYROID_WAVES = {
  a: 0.000921329, b: 0.001666915, c: -0.000313921, d: -0.001024582, e: 0.000227051,
};

const next = (i: number) => (i + 1) % 3;
const last = (i: number) => (i + 2) % 3;

/** Zero on the gyroid, positive in one labyrinth and negative in the other; and how it changes */
export function gyroid(p: Point): { value: number; slope: Point } {
  const { a, b, c, d, e } = GYROID_WAVES;
  const s = [1, 2, 3, 4].map((k) => p.map((x) => Math.sin(k * x)));
  const o = [1, 2, 3, 4].map((k) => p.map((x) => Math.cos(k * x)));
  let value = 4 * b * s[1][0] * s[1][1] * s[1][2];
  const slope: Point = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    const [j, h] = [next(i), last(i)];
    value += s[0][i] * o[0][j]
      + 2 * a * (s[0][i] * o[2][j] - s[2][i] * o[0][j])
      - 4 * c * (o[2][i] * o[1][j] * s[0][h] + o[1][i] * s[2][j] * o[0][h])
      - 2 * d * s[2][i] * o[2][j]
      - 4 * e * o[3][i] * s[0][j] * o[0][h];
    slope[i] = o[0][i] * o[0][j] - s[0][h] * s[0][i]
      + 2 * a * (o[0][i] * o[2][j] - 3 * s[0][h] * s[2][i] - 3 * o[2][i] * o[0][j] + s[2][h] * s[0][i])
      + 8 * b * o[1][i] * s[1][j] * s[1][h]
      - 4 * c * (-3 * s[2][i] * o[1][j] * s[0][h] - 2 * o[2][h] * s[1][i] * s[0][j] + o[2][j] * o[1][h] * o[0][i]
        - 2 * s[1][i] * s[2][j] * o[0][h] + 3 * o[1][h] * o[2][i] * o[0][j] - o[1][j] * s[2][h] * s[0][i])
      - 6 * d * (o[2][i] * o[2][j] - s[2][h] * s[2][i])
      - 4 * e * (-4 * s[3][i] * s[0][j] * o[0][h] + o[3][h] * o[0][i] * o[0][j] - o[3][j] * s[0][h] * s[0][i]);
  }
  return { value, slope };
}

/** Where three tunnels of the positive labyrinth meet, in eighths of a repeat. Minus these is the other one. */
const JUNCTIONS: Point[] = [[1, 1, 1], [3, 1, 7], [7, 3, 1], [1, 7, 3], [5, 5, 5], [7, 5, 3], [3, 7, 5], [5, 3, 7]];
const EIGHTH = Math.PI / 4;
const wrap = (x: number) => x - 8 * Math.round(x / 8);

/** The junction nearest to p, in the labyrinth on the given side */
export function nearestJunction(p: Point, side: 1 | -1): Point {
  let best = Infinity;
  let found = p;
  for (const n of JUNCTIONS) {
    const off = n.map((v, i) => wrap(side * v - p[i] / EIGHTH) * EIGHTH) as Point;
    const size = Math.hypot(...off);
    if (size < best) { best = size; found = [p[0] + off[0], p[1] + off[1], p[2] + off[2]]; }
  }
  return found;
}

/**
 * Straight lines along the diagonals of the repeating cube run down the middle of the tunnels without
 * ever meeting a wall. This finds the line in the given direction that is nearest to p: the place
 * where the field, averaged along the line, is greatest.
 */
export function straightTunnel(p: Point, direction: Point, side: 1 | -1): Point {
  const size = Math.hypot(...direction);
  const d = direction.map((v) => v / size);
  // A little to one side: a junction can lie on the axis between three tunnels, with nothing to choose between them
  const at: Point = [p[0] + 0.1, p[1] + 0.03, p[2] - 0.06];
  const n = 24;
  for (let i = 0; i < 200; i++) {
    const push = [0, 0, 0];
    for (let k = 0; k < n; k++) {
      const t = (k / n) * 2 * Math.PI * Math.sqrt(3);
      const { slope } = gyroid([at[0] + t * d[0], at[1] + t * d[1], at[2] + t * d[2]]);
      slope.forEach((v, j) => { push[j] += (side * v) / n; });
    }
    const along = push[0] * d[0] + push[1] * d[1] + push[2] * d[2];
    for (let j = 0; j < 3; j++) at[j] += 1.2 * (push[j] - along * d[j]);
  }
  return at;
}
