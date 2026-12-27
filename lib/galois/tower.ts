/**
 * Number fields built by adjoining one root after another, with exact arithmetic.
 *
 * An element is a list of fractions, one for each product of powers of the generators; the first
 * generator changes fastest. Step k adds a generator g with g^degree = relation, where the relation is a
 * list of `degree` elements of the field below. Whether each step really has that degree is for the tests.
 */
import { add, cx, mul, scale, type Complex } from '@/lib/complex/arithmetic';
import { absB, addR, divR, isZero, mulR, negR, nullspace, num, R0, R1, rat, reduceRows, same, showR, trim, Z0, type Rat } from './exact';

export type Elt = readonly Rat[];
export interface Step { name: string; degree: number; relation: readonly Elt[]; value: Complex }
export class Tower {
  readonly dim: number;
  /** Size of the field below each step. */
  readonly size: number[];
  constructor(readonly steps: readonly Step[]) {
    this.size = [];
    let d = 1;
    for (const s of steps) { this.size.push(d); d *= s.degree; }
    this.dim = d;
  }
  zero(): Rat[] { return new Array<Rat>(this.dim).fill(R0); }
  of(v: Rat | number): Rat[] { const e = this.zero(); e[0] = typeof v === 'number' ? rat(v) : v; return e; }
  one() { return this.of(1); }
  gen(k: number): Rat[] {
    const e = this.zero();
    if (this.steps[k].degree === 1) return this.lift(this.steps[k].relation[0]);
    e[this.size[k]] = R1;
    return e;
  }
  /** An element of a field further down, seen in this one. */
  lift(e: Elt): Rat[] { return [...e, ...new Array<Rat>(this.dim - e.length).fill(R0)]; }
  add(a: Elt, b: Elt): Rat[] { return a.map((v, i) => addR(v, b[i])); }
  neg(a: Elt): Rat[] { return a.map(negR); }
  sub(a: Elt, b: Elt): Rat[] { return this.add(a, this.neg(b)); }
  scale(a: Elt, k: Rat): Rat[] { return a.map((v) => mulR(v, k)); }
  eq(a: Elt, b: Elt) { return a.every((v, i) => same(v, b[i])); }
  isZero(a: Elt) { return a.every(isZero); }
  mul(a: Elt, b: Elt): Rat[] { return this.product(a, b, this.steps.length); }
  private product(a: Elt, b: Elt, level: number): Rat[] {
    if (!level) return [mulR(a[0], b[0])];
    const { degree, relation } = this.steps[level - 1];
    const w = this.size[level - 1];
    const none = () => new Array<Rat>(w).fill(R0);
    const part = (e: Elt, i: number) => e.slice(i * w, (i + 1) * w);
    const out: Rat[][] = Array.from({ length: 2 * degree - 1 }, none);
    const plus = (to: number, e: Elt) => (out[to] = out[to].map((v, i) => addR(v, e[i])));
    for (let i = 0; i < degree; i++) {
      const x = part(a, i);
      if (x.every(isZero)) continue;
      for (let j = 0; j < degree; j++) { const y = part(b, j); if (!y.every(isZero)) plus(i + j, this.product(x, y, level - 1)); }
    }
    for (let i = 2 * degree - 2; i >= degree; i--) {
      if (out[i].every(isZero)) continue;
      relation.forEach((r, j) => { if (!r.every(isZero)) plus(i - degree + j, this.product(out[i], [...r, ...new Array<Rat>(w - r.length).fill(R0)], level - 1)); });
    }
    return out.slice(0, degree).flat();
  }
  pow(a: Elt, n: number): Rat[] {
    if (n < 0) return this.pow(this.inv(a)!, -n);
    let [out, base] = [this.one(), a.slice()];
    for (let k = n; k > 0; k >>= 1) { if (k & 1) out = this.mul(out, base); if (k > 1) base = this.mul(base, base); }
    return out;
  }
  /** Row i holds a times the i-th basis product. */
  matrix(a: Elt): Rat[][] { return Array.from({ length: this.dim }, (_, i) => { const e = this.zero(); e[i] = R1; return this.mul(a, e); }); }
  inv(a: Elt): Rat[] | null {
    if (this.isZero(a)) return null;
    const m = this.matrix(a);
    // Solve Σ x_i (a · basis_i) = 1.
    const rows = Array.from({ length: this.dim }, (_, r) => [...m.map((row) => row[r]), r ? R0 : R1]);
    const s = reduceRows(rows);
    if (s.pivots.length !== this.dim || s.pivots.at(-1) === this.dim) return null;
    return s.rows.map((r) => r[this.dim]);
  }
  /** The monic polynomial of lowest degree over the fractions that has this root. */
  minimal(a: Elt): Rat[] {
    const powers: Rat[][] = [this.one()];
    for (;;) {
      const width = powers.length;
      const rows = Array.from({ length: this.dim }, (_, r) => powers.map((p) => p[r]));
      const k = nullspace(rows, width);
      if (k.length) { const v = trim(k[0]); return v.map((c) => divR(c, v[v.length - 1])); }
      powers.push(this.mul(powers[width - 1], a));
    }
  }
  /** Generator powers of the i-th basis product. */
  exponents(i: number): number[] { return this.steps.map((s) => { const e = i % s.degree; i = Math.floor(i / s.degree); return e; }); }
  value(a: Elt, at: readonly Complex[] = this.steps.map((s) => s.value)): Complex {
    let out = cx(0);
    a.forEach((c, i) => {
      if (isZero(c)) return;
      let t = cx(1);
      this.exponents(i).forEach((e, k) => { for (let j = 0; j < e; j++) t = mul(t, at[k]); });
      out = add(out, scale(t, num(c)));
    });
    return out;
  }
  /** The map that sends each generator to the given element and keeps the fractions. */
  send(a: Elt, images: readonly Elt[]): Rat[] {
    let out = this.zero();
    a.forEach((c, i) => {
      if (isZero(c)) return;
      let t = this.of(c);
      this.exponents(i).forEach((e, k) => { if (e) t = this.mul(t, this.pow(images[k], e)); });
      out = this.add(out, t);
    });
    return out;
  }
  /** Whether sending the generators there respects every relation. */
  respects(images: readonly Elt[]): boolean {
    return this.steps.every((s, k) => {
      let right = this.zero();
      s.relation.forEach((r, j) => { right = this.add(right, this.mul(this.send(this.lift(r), images), this.pow(images[k], j))); });
      return this.eq(this.pow(images[k], s.degree), right);
    });
  }
  monomial(i: number): string {
    return this.exponents(i).map((e, k) => (e ? (e > 1 ? `${this.steps[k].name}^{${e}}` : this.steps[k].name) : '')).join('');
  }
  show(a: Elt): string {
    let out = '';
    a.forEach((c, i) => {
      if (isZero(c)) return;
      const minus = c.n < Z0;
      const m = this.monomial(i);
      const size = showR({ n: absB(c.n), d: c.d });
      const body = !m ? size : size === '1' ? m : size.includes('/') ? `(${size})${m}` : `${size}${m}`;
      out += out ? `${minus ? ' − ' : ' + '}${body}` : `${minus ? '−' : ''}${body}`;
    });
    return out || '0';
  }
}
/** Rows of a linear map given by what it does to each basis product, ready for `nullspace`. */
export function fixedSpace(t: Tower, maps: readonly ((e: Elt) => Elt)[]): Rat[][] {
  const basis = Array.from({ length: t.dim }, (_, i) => { const e = t.zero(); e[i] = R1; return e; });
  const rows: Rat[][] = [];
  for (const f of maps) {
    const moved = basis.map((e) => t.sub(f(e), e));
    for (let r = 0; r < t.dim; r++) rows.push(moved.map((m) => m[r]));
  }
  return rows.length ? nullspace(rows, t.dim) : basis;
}
/** The dimension of the span. */
export const rank = (es: readonly Elt[]) => (es.length ? reduceRows(es).pivots.length : 0);
