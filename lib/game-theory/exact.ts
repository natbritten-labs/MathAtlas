/**
 * Exact arithmetic for payoffs. Everything the matrix solvers do is done in fractions, so an equilibrium
 * of 1/3 is 1/3 and a tie is a tie. The number type is shared with the Birch and Swinnerton-Dyer module.
 */
import { add, div, eq, isZero, mul, q, sign, sub, toNumber, type Q } from '@/lib/bsd/rational';

export { add, div, eq, isZero, mul, q, sign, sub, toNumber, type Q };

export const ZERO = q(0);
export const ONE = q(1);

export const compare = (a: Q, b: Q): number => sign(sub(a, b));
export const total = (xs: readonly Q[]): Q => xs.reduce(add, ZERO);
export const dot = (a: readonly Q[], b: readonly Q[]): Q => total(a.map((x, i) => mul(x, b[i])));
export const least = (xs: readonly Q[]): Q => xs.reduce((a, b) => (compare(b, a) < 0 ? b : a));
export const greatest = (xs: readonly Q[]): Q => xs.reduce((a, b) => (compare(b, a) > 0 ? b : a));

/** "−2/3", with a real minus sign. */
export function show(a: Q): string {
  const text = a.den === BigInt(1) ? a.num.toString() : `${a.num}/${a.den}`;
  return text.replace('-', '−');
}

/** "2/3" while it is short, otherwise a decimal marked as rounded. */
export function showShort(a: Q, longest = 7): string {
  const text = show(a);
  return text.length <= longest ? text : `≈${toNumber(a).toFixed(3).replace('-', '−')}`;
}

export const LARGEST_PAYOFF = 999;

/** Read a payoff such as 3, -2, 1.5 or 2/3. Null when it is not one, or is too large to lay out. */
export function parsePayoff(text: string): Q | null {
  const t = text.trim().replace(/[−–]/g, '-');
  const parts = /^(-?)(\d{0,3})(?:\.(\d{0,3})|\/(\d{1,3}))?$/.exec(t);
  if (!parts || !/\d/.test(t)) return null;
  const [, minus, whole, decimals, below] = parts;
  if (below !== undefined && (whole === '' || Number(below) === 0)) return null;
  const den = below !== undefined ? Number(below) : 10 ** (decimals?.length ?? 0);
  const num = Number(`${whole}${decimals ?? ''}` || '0');
  return q(minus ? -num : num, den);
}

export type Matrix = readonly (readonly Q[])[];
export const matrix = (rows: readonly (readonly number[])[]): Q[][] => rows.map((r) => r.map((x) => q(x)));
export const transpose = (m: Matrix): Q[][] => (m.length === 0 ? [] : m[0].map((_, j) => m.map((r) => r[j])));
/** Every row's payoff against a mix of columns. */
export const times = (m: Matrix, y: readonly Q[]): Q[] => m.map((r) => dot(r, y));

/** Solve a square system; null when it has no single answer. */
export function solveSquare(m: Matrix, b: readonly Q[]): Q[] | null {
  const n = m.length;
  const a = m.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    const p = a.findIndex((r, i) => i >= c && !isZero(r[c]));
    if (p < 0) return null;
    [a[c], a[p]] = [a[p], a[c]];
    const lead = a[c][c];
    a[c] = a[c].map((x) => div(x, lead));
    for (let i = 0; i < n; i++) {
      if (i === c || isZero(a[i][c])) continue;
      const f = a[i][c];
      a[i] = a[i].map((x, k) => sub(x, mul(f, a[c][k])));
    }
  }
  return a.map((r) => r[n]);
}

/**
 * The simplex method in exact arithmetic, with Bland's rule so that it cannot go round in circles.
 * Maximise c·x subject to Mx ≤ b and x ≥ 0, where b ≥ 0. Returns the best x and the dual prices,
 * or null if the maximum is unbounded.
 */
export function simplex(m: Matrix, b: readonly Q[], c: readonly Q[]): { best: Q; x: Q[]; prices: Q[] } | null {
  const rows = m.length;
  const cols = c.length;
  const t = m.map((r, i) => [...r, ...m.map((_, k) => (k === i ? ONE : ZERO)), b[i]]);
  let cost = [...c.map((x) => sub(ZERO, x)), ...m.map(() => ZERO), ZERO];
  const basis = m.map((_, i) => cols + i);
  for (;;) {
    const enter = cost.findIndex((x, k) => k < cols + rows && sign(x) < 0);
    if (enter < 0) break;
    let leave = -1;
    let ratio = ZERO;
    for (let i = 0; i < rows; i++) {
      if (sign(t[i][enter]) <= 0) continue;
      const r = div(t[i][cols + rows], t[i][enter]);
      const order = leave < 0 ? -1 : compare(r, ratio);
      if (order < 0 || (order === 0 && basis[i] < basis[leave])) {
        leave = i;
        ratio = r;
      }
    }
    if (leave < 0) return null;
    const pivot = t[leave][enter];
    t[leave] = t[leave].map((x) => div(x, pivot));
    const row = t[leave];
    for (let i = 0; i < rows; i++) {
      if (i === leave || isZero(t[i][enter])) continue;
      const f = t[i][enter];
      t[i] = t[i].map((x, k) => sub(x, mul(f, row[k])));
    }
    const f = cost[enter];
    cost = cost.map((x, k) => sub(x, mul(f, row[k])));
    basis[leave] = enter;
  }
  const x = c.map((_, k) => {
    const i = basis.indexOf(k);
    return i < 0 ? ZERO : t[i][cols + rows];
  });
  return { best: cost[cols + rows], x, prices: cost.slice(cols, cols + rows) };
}
