import type { Column } from './algebra';
import { complexOf, gluedSquare, keyOf, type Simplicial } from './simplicial';

/**
 * Cup products on a square with glued sides. Corners of the complex are numbered; on a triangle with corners
 * u < v < w the product of two rules a and b is a(uv) · b(vw), front edge times back edge.
 */
export interface GluedGrid {
  n: number;
  kind: 'torus' | 'klein' | 'projective';
  complex: Simplicial;
  /** The triangles as drawn: grid places of the corners, and the number of the triangle in the complex. */
  drawn: { corners: [number, number][]; face: number; sign: 1 | -1 }[];
  /** Name of a grid place in the complex. */
  name: (i: number, j: number) => number;
}
export function gluedGrid(kind: GluedGrid['kind'], n = 4): GluedGrid {
  const [across, up] = kind === 'torus' ? (['straight', 'straight'] as const) : kind === 'klein' ? (['flipped', 'straight'] as const) : (['flipped', 'flipped'] as const);
  const facets = gluedSquare(n, across, up);
  const complex = complexOf(facets);
  const places = new Map<string, number>();
  const drawn = facets.map((f, t) => {
    const [i, j] = [Math.floor(t / 2 / n), Math.floor(t / 2) % n];
    const corners: [number, number][] = t % 2 ? [[i, j], [i, j + 1], [i + 1, j + 1]] : [[i, j], [i + 1, j], [i + 1, j + 1]];
    corners.forEach((c, k) => places.set(c.join(), f[k]));
    const order = f.map((v, k) => [v, k]).sort((a, b) => a[0] - b[0]).map(([, k]) => k);
    const [a, b, c] = order.map((k) => corners[k]);
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    return { corners, face: complex.index[2].get(keyOf(f.slice().sort((x, y) => x - y)))!, sign: (area > 0 ? 1 : -1) as 1 | -1 };
  });
  return { n, kind, complex, drawn, name: (i, j) => places.get(`${i},${j}`)! };
}
/** A rule that gives each edge a whole number, by its place in the complex. */
export type Rule = number[];
/**
 * The rule that counts, with sign, how often an edge crosses a line parallel to a side of the square, just inside it.
 * Edges run from the lower to the higher corner number.
 */
export function crossingRule(g: GluedGrid, which: 'across' | 'up'): Rule {
  const rule = new Array<number>(g.complex.sizes[1]).fill(0);
  const c = which === 'across' ? 0 : 1;
  for (const t of g.drawn) t.corners.forEach((p, k) => {
    const q = t.corners[(k + 1) % 3];
    const [a, b] = [g.name(...p), g.name(...q)];
    const crosses = p[c] < g.n - 0.5 && q[c] > g.n - 0.5 ? 1 : p[c] > g.n - 0.5 && q[c] < g.n - 0.5 ? -1 : 0;
    rule[g.complex.index[1].get(keyOf([Math.min(a, b), Math.max(a, b)]))!] = a < b ? crosses : -crosses + 0;
  });
  return rule;
}
/** What a rule gives round each triangle; a cocycle gives zero everywhere, or zero modulo m. */
export const roundTriangles = (c: Simplicial, r: Rule): number[] => c.d[2].map((col: Column) => [...col].reduce((s, [e, v]) => s + v * r[e], 0));
export const isCocycle = (c: Simplicial, r: Rule, m = 0): boolean => roundTriangles(c, r).every((v) => (m ? v % m === 0 : v === 0));
/** Adds k times the change of a function that is 1 at one corner and 0 elsewhere. */
export const shiftAt = (c: Simplicial, r: Rule, corner: number, k: number): Rule => r.map((v, e) => {
  const [a, b] = c.simplices[1][e];
  return v + (b === corner ? k : 0) - (a === corner ? k : 0);
});
export function cup(c: Simplicial, a: Rule, b: Rule): number[] {
  return c.simplices[2].map(([u, v, w]) => a[c.index[1].get(keyOf([u, v]))!] * b[c.index[1].get(keyOf([v, w]))!]);
}
/** The product added up over the whole square, with each triangle turned the same way. */
export const total = (g: GluedGrid, product: readonly number[]): number => g.drawn.reduce((s, t) => s + t.sign * product[t.face], 0) + 0;

/** Signed crossings of two closed drawings on the square with straight glued sides, given as unbroken paths in the plane. */
export function signedCrossings(p: readonly (readonly [number, number])[], q: readonly (readonly [number, number])[]): { at: [number, number]; sign: number }[] {
  const out: { at: [number, number]; sign: number }[] = [];
  const cells = (path: readonly (readonly [number, number])[]) => path.slice(1).map((b, i) => {
    const a = path[i];
    const [kx, ky] = [Math.floor((a[0] + b[0]) / 2), Math.floor((a[1] + b[1]) / 2)];
    return [a[0] - kx, a[1] - ky, b[0] - a[0], b[1] - a[1]];
  });
  const [P, Q] = [cells(p), cells(q)];
  for (const [ax, ay, dx, dy] of P) for (const [bx0, by0, ex, ey] of Q) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const det = dx * ey - dy * ex;
    if (!det) continue;
    const [fx, fy] = [bx0 + i - ax, by0 + j - ay];
    const u = (fx * ey - fy * ex) / det;
    const v = (fx * dy - fy * dx) / det;
    if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
    const [x, y] = [ax + u * dx, ay + u * dy];
    out.push({ at: [x - Math.floor(x), y - Math.floor(y)], sign: Math.sign(det) });
  }
  return out;
}
