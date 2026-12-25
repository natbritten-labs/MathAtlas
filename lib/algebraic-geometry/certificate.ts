/** Certificates that a system has no solutions: multipliers q₁, …, qₖ with q₁f₁ + … + qₖfₖ = 1, found by linear algebra. */
import { add, constant, degree, equal, make, mul, terms, type Poly } from './poly';
import { Q0, Q1, qadd, qdiv, qmul, qneg, qzero, type Q } from './rational';

export function monomials(n: number, d: number): number[][] {
  const out: number[][] = [];
  const walk = (e: number[], left: number, i: number) => {
    if (i === n) {
      out.push(e);
      return;
    }
    for (let k = 0; k <= left; k++) walk([...e, k], left - k, i + 1);
  };
  walk([], d, 0);
  return out.sort((a, b) => a.reduce((s, v) => s + v, 0) - b.reduce((s, v) => s + v, 0));
}
export interface CertificateSearch {
  /** The multipliers, or null when none exist with q·f of degree at most `reach`. */
  multipliers: Poly[] | null;
  unknowns: number;
  equations: number;
}
/** Looks for multipliers such that every product has degree at most `reach`. Exact: a null answer is a proof that there are none of that size. */
export function certificate(fs: readonly Poly[], reach: number, target: Poly = constant(fs[0].n, 1)): CertificateSearch {
  const n = fs[0].n;
  const columns = fs.flatMap((f, i) => (degree(f) < 0 ? [] : monomials(n, reach - degree(f)).filter((e) => e.every((v) => v >= 0)).map((e) => ({ i, e }))));
  const rowOf = new Map<string, Map<number, Q>>();
  const put = (e: readonly number[], col: number, c: Q) => {
    const k = e.join();
    const r = rowOf.get(k) ?? new Map<number, Q>();
    r.set(col, c);
    rowOf.set(k, r);
  };
  columns.forEach(({ i, e }, col) => terms(fs[i]).forEach((t) => put(t.e.map((v, k) => v + e[k]), col, t.c)));
  const RHS = columns.length;
  for (const t of terms(target)) put(t.e, RHS, t.c);
  const solved: { pivot: number; row: Map<number, Q> }[] = [];
  const byPivot = new Map<number, Map<number, Q>>();
  const equations = rowOf.size;
  for (const row of [...rowOf.values()].sort((a, b) => a.size - b.size)) {
    while (row.size) {
      const k = Math.min(...row.keys());
      if (k === RHS) return { multipliers: null, unknowns: RHS, equations }; // 0 = something else
      const by = byPivot.get(k);
      const c = row.get(k)!;
      if (!by) {
        for (const [j, v] of row) row.set(j, qdiv(v, c));
        byPivot.set(k, row);
        solved.push({ pivot: k, row });
        break;
      }
      for (const [j, v] of by) {
        const s = qadd(row.get(j) ?? Q0, qneg(qmul(c, v)));
        if (qzero(s)) row.delete(j);
        else row.set(j, s);
      }
    }
  }
  // back substitution with every free unknown zero
  const value = new Map<number, Q>();
  solved.sort((a, b) => b.pivot - a.pivot);
  for (const { pivot, row } of solved) {
    let s = row.get(RHS) ?? Q0;
    for (const [j, v] of row) if (j !== pivot && j !== RHS) s = qadd(s, qneg(qmul(v, value.get(j) ?? Q0)));
    value.set(pivot, s);
  }
  const multipliers = fs.map((_, i) => make(n, columns.flatMap((c, col) => (c.i === i && value.get(col) && !qzero(value.get(col)!) ? [{ e: c.e, c: value.get(col)! }] : []))));
  return { multipliers, unknowns: RHS, equations };
}
export const checks = (fs: readonly Poly[], qs: readonly Poly[], target: Poly = constant(fs[0].n, Q1)) => equal(fs.reduce((s, f, i) => add(s, mul(f, qs[i])), make(fs[0].n, [])), target);
