/**
 * Two-player games written as a table, solved exactly.
 *
 * All equilibria come from the corners of the two best-reply polytopes: a pair of corners is an equilibrium
 * when, for every strategy, either it is not played or it is a best reply. That finds every equilibrium of a
 * game, including games where they form a continuous family, which is reported as a family and not as a list
 * of points. Lemke and Howson's path-following method is a separate route to one of them.
 */
import { ONE, ZERO, add, compare, div, dot, eq, greatest, isZero, least, mul, q, sign, simplex, solveSquare, sub, times, toNumber, total, transpose, type Matrix, type Q } from './exact';

export interface Bimatrix {
  /** What the player choosing a row receives. */
  a: Matrix;
  /** What the player choosing a column receives. */
  b: Matrix;
}

export interface Equilibrium {
  x: Q[];
  y: Q[];
  rowGets: Q;
  columnGets: Q;
}

const shifted = (m: Matrix): Q[][] => {
  const low = least(m.flat());
  return m.map((r) => r.map((v) => sub(v, sub(low, ONE))));
};

/** The value of a game where the column player loses what the row player wins, with a best mix for each. */
export function solveZeroSum(a: Matrix): { value: Q; x: Q[]; y: Q[] } {
  const low = sub(least(a.flat()), ONE);
  const m = shifted(a);
  const found = simplex(m, m.map(() => ONE), m[0].map(() => ONE));
  if (!found) throw new Error('a table with positive entries is always bounded');
  const v = div(ONE, found.best);
  return { value: add(v, low), x: found.prices.map((p) => mul(p, v)), y: found.x.map((p) => mul(p, v)) };
}

/** What each mix guarantees: the worst that can happen to the row player, and the most the column player can lose. */
export const guarantees = (a: Matrix, x: readonly Q[], y: readonly Q[]): { floor: Q; ceiling: Q } => ({
  floor: least(times(transpose(a), x)),
  ceiling: greatest(times(a, y)),
});

export type Dominator = { by: Q[]; pure: boolean };

/**
 * How strategy i can be beaten whatever the other player does: a mix of the others that always pays
 * strictly more, or null. A single strategy is preferred to a mix when one will do.
 */
export function strictDominator(m: Matrix, i: number): Dominator | null {
  const others = m.map((_, k) => k).filter((k) => k !== i);
  const single = others.find((k) => m[k].every((v, j) => compare(v, m[i][j]) > 0));
  if (single !== undefined) return { by: m.map((_, k) => (k === single ? ONE : ZERO)), pure: true };
  if (others.length < 2) return null;
  // A mix that always gains exists exactly when the game of gains has a positive value.
  const gains = others.map((k) => m[k].map((v, j) => sub(v, m[i][j])));
  const { value: gain, x } = solveZeroSum(gains);
  if (sign(gain) <= 0) return null;
  return { by: m.map((_, k) => (k === i ? ZERO : x[others.indexOf(k)])), pure: false };
}

/** Another single strategy that is never worse and sometimes better. */
export function weakDominator(m: Matrix, i: number): number | null {
  const k = m.findIndex((r, n) => n !== i && r.every((v, j) => compare(v, m[i][j]) >= 0) && r.some((v, j) => compare(v, m[i][j]) > 0));
  return k < 0 ? null : k;
}

export interface Removal {
  player: 'row' | 'column';
  index: number;
  /** The mix that beats it, over the original strategies. */
  by: Q[];
  pure: boolean;
}

const restrict = (m: Matrix, rows: readonly number[], cols: readonly number[]) => rows.map((i) => cols.map((j) => m[i][j]));

/** The next strictly dominated strategy when only these rows and columns are left. */
export function nextRemoval(g: Bimatrix, rows: readonly number[], cols: readonly number[]): Removal | null {
  const spread = (by: Q[], kept: readonly number[], n: number) => Array.from({ length: n }, (_, k) => (kept.includes(k) ? by[kept.indexOf(k)] : ZERO));
  const a = restrict(g.a, rows, cols);
  for (let i = 0; i < rows.length; i++) {
    const d = strictDominator(a, i);
    if (d) return { player: 'row', index: rows[i], by: spread(d.by, rows, g.a.length), pure: d.pure };
  }
  const b = transpose(restrict(g.b, rows, cols));
  for (let j = 0; j < cols.length; j++) {
    const d = strictDominator(b, j);
    if (d) return { player: 'column', index: cols[j], by: spread(d.by, cols, g.a[0].length), pure: d.pure };
  }
  return null;
}

/** Strike out strictly dominated strategies until none is left. The order does not matter for the result. */
export function eliminate(g: Bimatrix): { steps: Removal[]; rows: number[]; cols: number[] } {
  let rows = g.a.map((_, i) => i);
  let cols = g.a[0].map((_, j) => j);
  const steps: Removal[] = [];
  for (let next = nextRemoval(g, rows, cols); next; next = nextRemoval(g, rows, cols)) {
    const { player, index } = next;
    steps.push(next);
    if (player === 'row') rows = rows.filter((i) => i !== index);
    else cols = cols.filter((j) => j !== index);
  }
  return { steps, rows, cols };
}

export function bestReplies(m: Matrix, against: readonly Q[]): number[] {
  const pays = times(m, against);
  const top = greatest(pays);
  return pays.flatMap((p, i) => (eq(p, top) ? [i] : []));
}

/** The cells where neither player gains by switching alone. */
export function pureEquilibria({ a, b }: Bimatrix): [number, number][] {
  return a.flatMap((r, i) => r.flatMap((v, j): [number, number][] =>
    a.every((s) => compare(s[j], v) <= 0) && b[i].every((w) => compare(w, b[i][j]) <= 0) ? [[i, j]] : []));
}

export function isEquilibrium(g: Bimatrix, x: readonly Q[], y: readonly Q[]): boolean {
  const proper = (p: readonly Q[]) => p.every((v) => sign(v) >= 0) && eq(total(p), ONE);
  const replies = (m: Matrix, mine: readonly Q[], other: readonly Q[]) => {
    const best = bestReplies(m, other);
    return mine.every((v, i) => isZero(v) || best.includes(i));
  };
  return proper(x) && proper(y) && replies(g.a, x, y) && replies(transpose(g.b), y, x);
}

interface Corner {
  point: Q[];
  /** Strategies that are unplayed or, for the other player, best replies. */
  labels: Set<number>;
}

function* choose(n: number, k: number, from = 0): Generator<number[]> {
  if (k === 0) yield [];
  else for (let i = from; i <= n - k; i++) for (const rest of choose(n, k - 1, i + 1)) yield [i, ...rest];
}

/** Corners of {x ≥ 0, Mx ≤ 1} other than the origin. Constraint k is x_k ≥ 0 for k < size, then the rows of M. */
function corners(m: Matrix, size: number, label: (k: number) => number): Corner[] {
  const faces: Q[][] = [...Array.from({ length: size }, (_, k) => Array.from({ length: size }, (_, i) => (i === k ? ONE : ZERO))), ...m.map((r) => [...r])];
  const limits = faces.map((_, k) => (k < size ? ZERO : ONE));
  const seen = new Map<string, Corner>();
  for (const tight of choose(faces.length, size)) {
    const x = solveSquare(tight.map((k) => faces[k]), tight.map((k) => limits[k]));
    if (!x || x.some((v) => sign(v) < 0) || x.every(isZero)) continue;
    const key = x.map((v) => `${v.num}/${v.den}`).join();
    if (seen.has(key)) continue;
    const reach = times(m, x);
    if (reach.some((v) => compare(v, ONE) > 0)) continue;
    const labels = new Set<number>();
    x.forEach((v, k) => isZero(v) && labels.add(label(k)));
    reach.forEach((v, k) => eq(v, ONE) && labels.add(label(size + k)));
    const sum = total(x);
    seen.set(key, { point: x.map((v) => div(v, sum)), labels });
  }
  return [...seen.values()];
}

export interface EquilibriumSet {
  /** Corners of the family. A single entry means a single, isolated equilibrium. */
  corners: Equilibrium[];
  /** Whether the family is more than one point. */
  continuum: boolean;
}

export function outcome({ a, b }: Bimatrix, x: Q[], y: Q[]): Equilibrium {
  return { x, y, rowGets: dot(x, times(a, y)), columnGets: dot(x, times(b, y)) };
}

/**
 * Every equilibrium, grouped into connected families. In a family, neighbouring corners are joined by
 * whole segments of equilibria.
 */
export function allEquilibria(g: Bimatrix): EquilibriumSet[] {
  const m = g.a.length;
  const n = g.a[0].length;
  const rowCorners = corners(transpose(shifted(g.b)), m, (k) => k);
  const columnCorners = corners(shifted(g.a), n, (k) => (k < n ? m + k : k - n));
  const pairs: [number, number][] = [];
  rowCorners.forEach((p, i) => columnCorners.forEach((r, j) => {
    if (Array.from({ length: m + n }, (_, k) => k).every((k) => p.labels.has(k) || r.labels.has(k))) pairs.push([i, j]);
  }));
  const group = pairs.map((_, k) => k);
  const find = (k: number): number => (group[k] === k ? k : (group[k] = find(group[k])));
  pairs.forEach((p, k) => pairs.forEach((r, l) => {
    if (l < k && (p[0] === r[0] || p[1] === r[1])) group[find(k)] = find(l);
  }));
  const families = new Map<number, Equilibrium[]>();
  pairs.forEach(([i, j], k) => {
    const list = families.get(find(k)) ?? [];
    list.push(outcome(g, rowCorners[i].point, columnCorners[j].point));
    families.set(find(k), list);
  });
  return [...families.values()].map((c) => ({ corners: c, continuum: c.length > 1 }));
}

/**
 * Lemke and Howson, 1964: drop one label and follow the edges of the two polytopes until it is picked up
 * again. Ties are broken lexicographically, so the path always ends. `start` is 0 to m + n − 1.
 */
export function lemkeHowson(g: Bimatrix, start: number): Equilibrium & { steps: number } {
  const m = g.a.length;
  const n = g.a[0].length;
  const makeTable = (rows: Q[][], own: (k: number) => number, slack: (i: number) => number) => ({
    // Columns: the player's own strategies, then the slacks, then the right-hand side.
    t: rows.map((r, i) => [...r, ...rows.map((_, k) => (k === i ? ONE : ZERO)), ONE]),
    names: [...rows[0].map((_, k) => own(k)), ...rows.map((_, i) => slack(i))],
    basis: rows.map((_, i) => slack(i)),
    first: rows[0].length,
  });
  // In x-space a slack carries the label of a column; in y-space, of a row.
  const xs = makeTable(transpose(shifted(g.b)), (k) => k, (j) => m + j);
  const ys = makeTable(shifted(g.a), (k) => m + k, (i) => i);
  let table = start < m ? xs : ys;
  let enter = start;
  let steps = 0;
  for (;;) {
    steps++;
    const { t, names, basis, first } = table;
    const col = names.indexOf(enter);
    const last = names.length;
    const order = [last, ...basis.map((_, k) => first + k)];
    let leave = -1;
    for (let i = 0; i < t.length; i++) {
      if (sign(t[i][col]) <= 0) continue;
      if (leave < 0) { leave = i; continue; }
      for (const k of order) {
        const c = compare(mul(t[i][k], t[leave][col]), mul(t[leave][k], t[i][col]));
        if (c < 0) leave = i;
        if (c !== 0) break;
      }
    }
    const pivot = t[leave][col];
    t[leave] = t[leave].map((v) => div(v, pivot));
    for (let i = 0; i < t.length; i++) {
      if (i === leave || isZero(t[i][col])) continue;
      const f = t[i][col];
      t[i] = t[i].map((v, k) => sub(v, mul(f, t[leave][k])));
    }
    const out = basis[leave];
    basis[leave] = enter;
    if (out === start) break;
    enter = out;
    table = table === xs ? ys : xs;
  }
  const read = (table: typeof xs, size: number, own: (k: number) => number) => {
    const raw = Array.from({ length: size }, (_, k) => {
      const i = table.basis.indexOf(own(k));
      return i < 0 ? ZERO : table.t[i][table.names.length];
    });
    const sum = total(raw);
    return raw.map((v) => div(v, sum));
  };
  return { ...outcome(g, read(xs, m, (k) => k), read(ys, n, (k) => m + k)), steps };
}

/**
 * The best correlated equilibrium for a goal: a distribution over cells such that a player told only their
 * own part of the drawn cell never gains by doing something else.
 */
export function bestCorrelated(g: Bimatrix, rowWeight = 1, columnWeight = 1): { p: Q[][]; rowGets: Q; columnGets: Q } {
  const m = g.a.length;
  const n = g.a[0].length;
  const cells = g.a.flatMap((r, i) => r.map((_, j) => [i, j] as const));
  const rules: Q[][] = [cells.map(() => ONE)];
  for (let i = 0; i < m; i++) for (let k = 0; k < m; k++) if (k !== i) rules.push(cells.map(([r, c]) => (r === i ? sub(g.a[k][c], g.a[i][c]) : ZERO)));
  for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) if (k !== j) rules.push(cells.map(([r, c]) => (c === j ? sub(g.b[r][k], g.b[r][j]) : ZERO)));
  const goal = cells.map(([i, j]) => add(mul(q(rowWeight), g.a[i][j]), mul(q(columnWeight), g.b[i][j])));
  // Raising every payoff by the same amount changes nothing except that the chances now add up to one.
  const lift = sub(ONE, least(goal));
  const found = simplex(rules, rules.map((_, k) => (k === 0 ? ONE : ZERO)), goal.map((v) => add(v, lift)));
  if (!found) throw new Error('chances are bounded');
  const p = g.a.map((r, i) => r.map((_, j) => found.x[i * n + j]));
  return { p, rowGets: total(p.map((r, i) => dot(r, g.a[i]))), columnGets: total(p.map((r, i) => dot(r, g.b[i]))) };
}

/** By how much someone told to play each strategy would gain by disobeying; nobody does at a correlated equilibrium. */
export function temptation(g: Bimatrix, p: readonly (readonly number[])[]): number {
  const a = g.a.map((r) => r.map(toNumber));
  const b = g.b.map((r) => r.map(toNumber));
  let most = 0;
  a.forEach((r, i) => a.forEach((s) => { most = Math.max(most, r.reduce((t, _, j) => t + p[i][j] * (s[j] - r[j]), 0)); }));
  a[0].forEach((_, j) => a[0].forEach((__, k) => { most = Math.max(most, b.reduce((t, r, i) => t + p[i][j] * (r[k] - r[j]), 0)); }));
  return most;
}
