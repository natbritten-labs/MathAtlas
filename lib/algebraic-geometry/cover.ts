/** Pictures and counts of a complex curve spread out over the x-plane. */
import { abs, cx, sub, type Complex } from '@/lib/complex/arithmetic';
import { polyRoots } from '@/lib/complex/polynomial';
import { slicePoly, type GenusReport, type Sheets } from './monodromy';

export interface Patch {
  /** Four corners, each a value of x and one of the matching values of y. */
  corners: { x: Complex; y: Complex }[];
}
/**
 * The surface as small patches over a square of the x-plane. Neighbouring values of y are matched by
 * nearness. A square where that fails, next to a branch point, is cut into four and tried again; only a
 * tiny gap is left in the end.
 */
export function patches(s: Pick<Sheets, 'columns'>, reach: number, cells: number): Patch[] {
  const store = new Map<string, { x: Complex; y: Complex[] }>();
  const node = (a: number, b: number) => {
    const key = `${a},${b}`;
    let n = store.get(key);
    if (!n) {
      const x = cx(-reach + (2 * reach * a) / cells + 1e-4, -reach + (2 * reach * b) / cells + 0.7e-4);
      store.set(key, (n = { x, y: polyRoots(slicePoly(s, x)) }));
    }
    return n;
  };
  const next = (from: Complex, list: Complex[]) => {
    const d = list.map((z) => abs(sub(z, from)));
    const k = d.indexOf(Math.min(...d));
    const other = Math.min(...list.map((z, i) => (i === k ? Infinity : abs(sub(z, list[k])))));
    return d[k] < 0.45 * other ? list[k] : null;
  };
  const out: Patch[] = [];
  const cell = (i: number, j: number, h: number, depth: number) => {
    const c = [node(i, j), node(i + h, j), node(i + h, j + h), node(i, j + h)];
    if (c.some((n) => n.y.length !== c[0].y.length)) return;
    const found: Patch[] = [];
    for (const y0 of c[0].y) {
      const y1 = next(y0, c[1].y);
      const y2 = y1 && next(y1, c[2].y);
      const y3 = y2 && next(y2, c[3].y);
      if (y1 && y2 && y3 && next(y3, c[0].y) === y0) found.push({ corners: [y0, y1, y2, y3].map((y, k) => ({ x: c[k].x, y })) });
    }
    if (found.length < c[0].y.length && depth < 5) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) cell(i + (a * h) / 2, j + (b * h) / 2, h / 2, depth + 1);
    else out.push(...found);
  };
  for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) cell(i, j, 1, 0);
  return out;
}

export interface Tally {
  sheets: number;
  /** For each place where sheets are joined: how many points of the curve lie there, and how many are missing. */
  places: { cycles: number[]; missing: number }[];
  euler: number;
  genus: number;
}
/** Riemann and Hurwitz's count for each piece: sheets × 2, less what is missing at each joining place. */
export function tally(r: GenusReport): Tally[] {
  const round = (p: number[], own: number[]) => {
    const seen = new Set<number>();
    const cycles: number[] = [];
    for (const i of own) {
      if (seen.has(i)) continue;
      let n = 0;
      for (let j = i; !seen.has(j); j = p[j]) {
        seen.add(j);
        n++;
      }
      cycles.push(n);
    }
    return { cycles: cycles.sort((a, b) => b - a), missing: own.length - cycles.length };
  };
  return r.pieces.map((p) => {
    const places = [...r.turns, r.infinity].map((t) => round(t, p.sheets));
    return { sheets: p.sheets.length, places, euler: 2 * p.sheets.length - places.reduce((n, v) => n + v.missing, 0), genus: p.genus };
  });
}
