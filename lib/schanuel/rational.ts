const B0 = BigInt(0);
const B1 = BigInt(1);

/** Exact fractions in lowest terms, with a positive denominator. */
export interface Rat {
  n: bigint;
  d: bigint;
}

export const absBig = (a: bigint): bigint => (a < B0 ? -a : a);
export function gcdBig(a: bigint, b: bigint): bigint {
  [a, b] = [absBig(a), absBig(b)];
  while (b) [a, b] = [b, a % b];
  return a;
}
export const lcmBig = (a: bigint, b: bigint): bigint => (a && b ? absBig(a / gcdBig(a, b) * b) : B0);

export function rat(n: bigint | number, d: bigint | number = B1): Rat {
  let [p, q] = [BigInt(n), BigInt(d)];
  if (!q) throw new Error('Division by zero');
  const g = gcdBig(p, q) * (q < B0 ? -B1 : B1);
  p /= g;
  q /= g;
  return { n: p, d: q };
}
export const R0 = rat(B0);
export const R1 = rat(B1);
export const radd = (a: Rat, b: Rat): Rat => rat(a.n * b.d + b.n * a.d, a.d * b.d);
const rsub = (a: Rat, b: Rat): Rat => rat(a.n * b.d - b.n * a.d, a.d * b.d);
export const rmul = (a: Rat, b: Rat): Rat => rat(a.n * b.n, a.d * b.d);
const rdiv = (a: Rat, b: Rat): Rat => rat(a.n * b.d, a.d * b.n);
export const rneg = (a: Rat): Rat => ({ n: -a.n, d: a.d });
export const ratKey = (a: Rat): string => (a.d === B1 ? `${a.n}` : `${a.n}/${a.d}`);
/** A whole number for reading: past 60 digits only its ends and its length. */
export const longText = (n: bigint): string => {
  const s = String(n).replace('-', '−');
  return s.length <= 60 ? s : `${s.slice(0, 12)}…${s.slice(-6)} (${s.replace('−', '').length} digits)`;
};
export const ratText = (a: Rat): string => (a.d === B1 ? longText(a.n) : `${longText(a.n)}/${longText(a.d)}`);
export const ratNumber = (a: Rat): number => {
  const direct = Number(a.n) / Number(a.d);
  return Number.isFinite(direct) ? direct : NaN;
};

/** Reduced row echelon form over the fractions. Returns the nonzero rows and their pivot columns. */
export function rowReduce(rows: readonly (readonly Rat[])[]): { rows: Rat[][]; pivots: number[] } {
  const m = rows.map((r) => r.slice());
  const width = m[0]?.length ?? 0;
  const pivots: number[] = [];
  let at = 0;
  for (let c = 0; c < width && at < m.length; c++) {
    const p = m.findIndex((r, i) => i >= at && r[c].n !== B0);
    if (p < 0) continue;
    [m[at], m[p]] = [m[p], m[at]];
    const lead = m[at][c];
    m[at] = m[at].map((v) => rdiv(v, lead));
    for (let i = 0; i < m.length; i++) {
      const f = m[i][c];
      if (i !== at && f.n !== B0) m[i] = m[i].map((v, j) => rsub(v, rmul(f, m[at][j])));
    }
    pivots.push(c);
    at++;
  }
  return { rows: m.slice(0, at), pivots };
}

export const rankOf = (rows: readonly (readonly Rat[])[]): number => rowReduce(rows).pivots.length;

/** Vectors v with row · v = 0 for every row, scaled to whole numbers with no common factor. */
export function kernel(rows: readonly (readonly Rat[])[], width: number): bigint[][] {
  const { rows: r, pivots } = rowReduce(rows);
  const free = Array.from({ length: width }, (_, i) => i).filter((i) => !pivots.includes(i));
  return free.map((f) => {
    const v = Array.from({ length: width }, (_, i) => (i === f ? R1 : R0));
    pivots.forEach((p, k) => (v[p] = rneg(r[k][f])));
    return primitive(v);
  });
}

/** Scale to whole numbers with no common factor, the first nonzero one positive. */
function primitive(v: readonly Rat[]): bigint[] {
  const l = v.reduce((a, x) => lcmBig(a, x.d), B1);
  const w = v.map((x) => (x.n * l) / x.d);
  const g = w.reduce((a, x) => gcdBig(a, x), B0) || B1;
  const s = (w.find((x) => x !== B0) ?? B1) < B0 ? -g : g;
  return w.map((x) => x / s);
}
