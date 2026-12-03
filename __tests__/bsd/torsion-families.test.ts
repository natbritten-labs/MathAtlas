import { describe, expect, it } from 'vitest';
import {
  FAMILIES,
  familyMember,
  familyMembers,
  fromShortModel,
  groupName,
  integralModel,
  mazurGroups,
  nagellLutzRun,
  reductionTable,
  tateNormalForm,
  torsionGenerators,
  type RationalCoefficients,
} from '@/lib/bsd/torsion-families';
import { addPoints, curve, invariants, multiply, onCurve, orderOf, rpoint, samePoint, type RPoint } from '@/lib/bsd/curve';
import { torsionBoundFromReduction, torsionPoints, torsionStructure } from '@/lib/bsd/torsion';
import { CATALOGUE, getEntry } from '@/lib/bsd/catalogue';
import { isInteger, mul, q, sub, valuationQ } from '@/lib/bsd/rational';
import { countPoints } from '@/lib/langlands/elliptic';
import { primesUpTo } from '@/lib/langlands/arith';

const last = <T,>(xs: readonly T[]): T => xs[xs.length - 1];
const key = (P: RPoint) => (P === null ? 'O' : `${P.x.num}/${P.x.den},${P.y.num}/${P.y.den}`);

describe('Mazur’s fifteen groups', () => {
  it('lists ℤ/n for n = 1…10, 12 and ℤ/2 × ℤ/2m for m = 1…4', () => {
    const groups = mazurGroups();
    expect(groups).toHaveLength(15);
    expect(groups.slice(0, 11).map((g) => g.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12]);
    expect(groups.slice(11).map((g) => g.order)).toEqual([4, 8, 12, 16]);
    expect(groups.slice(11).map((g) => g.factors)).toEqual([[2, 2], [2, 4], [2, 6], [2, 8]]);
    expect(groups[0].factors).toEqual([]);
    expect(new Set(groups.map((g) => g.id)).size).toBe(15);
    expect(groupName([2, 8])).toBe('ℤ/2 × ℤ/8');
    expect(groupName([])).toBe('trivial');
  });
});

describe('integral models', () => {
  it('clears denominators with the smallest u, keeping (0, 0) and its order', () => {
    // b = t² − 1/16 at t = 1/2: b = 3/16, so u = 4 makes every uⁱaᵢ whole.
    const a = tateNormalForm(q(3, 16), q(0));
    const model = integralModel(a)!;
    expect(model.u).toBe(BigInt(4));
    expect(model.curve).toEqual(curve(4, -3, -12, 0, 0));
    expect(orderOf(model.curve, rpoint(0, 0), 12)).toBe(4);
  });
  it('is minimal: dividing u by any of its primes leaves a fraction', () => {
    for (const fam of FAMILIES) {
      for (const t of fam.parameters) {
        const a = fam.coefficients(t)!;
        const { u } = integralModel(a)!;
        if (u === BigInt(1)) continue;
        for (const p of [2, 3, 5, 7, 11, 13]) {
          if (u % BigInt(p) !== BigInt(0)) continue;
          const v = u / BigInt(p);
          const weights = [1, 2, 3, 4, 6];
          const allWhole = (a as RationalCoefficients).every((c, i) => isInteger(mul(c, q(v ** BigInt(weights[i])))));
          expect(allWhole).toBe(false);
        }
      }
    }
  });
  it('returns null when the coefficients pass 2⁵³', () => {
    expect(integralModel([q(1), q(0), q(BigInt('100000000000000000000')), q(0), q(0)])).toBeNull();
  });
});

describe('Tate normal form', () => {
  it('has 2P = (b, bc) and 3P = (c, b − c) for P = (0, 0)', () => {
    for (const [b, c] of [[q(3), q(2)], [q(-5, 2), q(1, 3)], [q(7), q(-4)]]) {
      const E = integralModel(tateNormalForm(b, c))!;
      // Undo the scaling: x = u²x', y = u³y'.
      const u = q(E.u);
      const u2 = mul(u, u);
      const u3 = mul(u2, u);
      const P2 = multiply(E.curve, 2, rpoint(0, 0))!;
      const P3 = multiply(E.curve, 3, rpoint(0, 0))!;
      expect(samePoint({ x: P2.x, y: P2.y }, { x: mul(b, u2), y: mul(mul(b, c), u3) })).toBe(true);
      expect(samePoint({ x: P3.x, y: P3.y }, { x: mul(c, u2), y: mul(sub(b, c), u3) })).toBe(true);
    }
  });
});

describe('Kubert’s families', () => {
  it('one family for each of the fifteen groups', () => {
    expect(FAMILIES.map((f) => f.id).sort()).toEqual(mazurGroups().map((g) => g.id).sort());
    for (const f of FAMILIES) expect(f.factors).toEqual(mazurGroups().find((g) => g.id === f.id)!.factors);
  });

  for (const fam of FAMILIES) {
    it(`${groupName(fam.factors)}: every offered t gives a nonsingular curve with exactly that torsion`, () => {
      const members = familyMembers(fam);
      expect(members.length).toBe(fam.parameters.length);
      expect(members.length).toBeGreaterThanOrEqual(3);
      for (const m of members) {
        expect(invariants(m.curve).discriminant).not.toBe(BigInt(0));
        expect(m.structure).toEqual(fam.factors);
        expect(m.matches).toBe(true);
        expect(m.torsion.every((t) => onCurve(m.curve, t.point))).toBe(true);
        // The orders are those of the group: for ℤ/n, φ(d) points of each order d | n.
        const orders = m.torsion.map((t) => t.order);
        expect(orders.every((o) => fam.factors.length === 0 ? o === 1 : fam.factors[fam.factors.length - 1] % o === 0)).toBe(true);
        // Closed under addition.
        const keys = new Set(m.torsion.map((t) => key(t.point)));
        for (const s of m.torsion) for (const t of m.torsion) expect(keys.has(key(addPoints(m.curve, s.point, t.point)))).toBe(true);
      }
      // Distinct parameters give distinct equations.
      expect(new Set(members.map((m) => JSON.stringify(m.curve))).size).toBe(members.length);
    });
  }

  it('the generators span the whole group', () => {
    for (const fam of FAMILIES) {
      for (const m of familyMembers(fam).slice(0, 3)) {
        const gens = torsionGenerators(m.curve, m.torsion);
        expect(gens.length).toBe(fam.factors.length);
        const span = new Set<string>();
        const n1 = gens[0] ? orderOf(m.curve, gens[0], 12) : 1;
        const n2 = gens[1] ? 2 : 1;
        for (let i = 0; i < n1; i++)
          for (let j = 0; j < n2; j++) span.add(key(addPoints(m.curve, multiply(m.curve, i, gens[0] ?? null), multiply(m.curve, j, gens[1] ?? null))));
        expect(span.size).toBe(m.torsion.length);
      }
    }
  });

  it('special parameters are honest: the ℤ/2 family at t = −1 has six torsion points', () => {
    const m = familyMember(FAMILIES.find((f) => f.id === '2')!, q(-1))!;
    expect(m.structure).toEqual([6]);
    expect(m.matches).toBe(false);
  });

  it('refuses singular members', () => {
    // y² + txy + y = x³ has Δ = t³ − 27, zero at t = 3.
    expect(familyMember(FAMILIES.find((f) => f.id === '3')!, q(3))).toBeNull();
    // y² = x(x − 1)(x − t) is singular at t = 0 and t = 1.
    expect(familyMember(FAMILIES.find((f) => f.id === '2x2')!, q(1))).toBeNull();
    expect(familyMember(FAMILIES.find((f) => f.id === '2x2')!, q(0))).toBeNull();
    // A zero denominator in the formula: the ℤ/8 family divides by t.
    expect(familyMember(FAMILIES.find((f) => f.id === '8')!, q(0))).toBeNull();
  });
});

describe('Nagell–Lutz, step by step', () => {
  it('finds the same torsion as torsionPoints on every catalogue curve, and the LMFDB orders', () => {
    for (const e of CATALOGUE) {
      const run = nagellLutzRun(e.curve);
      const mine = new Map(run.torsion.map((t) => [key(t.point), t.order]));
      const theirs = new Map(torsionPoints(e.curve).map((t) => [key(t.point), t.order]));
      expect(mine).toEqual(theirs);
      if (e.ref?.torsion) expect(run.torsion.length).toBe(e.ref.torsion);
    }
    expect(torsionStructure(nagellLutzRun(getEntry('15a1').curve).torsion)).toEqual([2, 4]);
    expect(nagellLutzRun(getEntry('14a1').curve).torsion).toHaveLength(6);
  });

  it('D = 4A³ + 27B² = −2⁸·3¹²·Δ, its factorisation multiplies back, and the candidates are 0 and every Y with Y² | D', () => {
    for (const e of CATALOGUE) {
      const run = nagellLutzRun(e.curve);
      expect(run.D).toBe(BigInt(4) * run.A ** BigInt(3) + BigInt(27) * run.B ** BigInt(2));
      expect(run.D).toBe(BigInt(-(2 ** 8) * 3 ** 12) * invariants(e.curve).discriminant);
      const absD = run.D < BigInt(0) ? -run.D : run.D;
      expect(run.factorisation.reduce((acc, { p, k }) => acc * BigInt(p) ** BigInt(k), BigInt(1))).toBe(absD);
      const expected = 1 + run.factorisation.reduce((acc, { k }) => acc * (Math.floor(k / 2) + 1), 1);
      expect(run.candidates).toHaveLength(expected);
      expect(run.candidates[0].Y).toBe(BigInt(0));
      for (const c of run.candidates.slice(1)) expect(absD % (c.Y * c.Y)).toBe(BigInt(0));
      for (const c of run.candidates)
        for (const o of c.outcomes) {
          if (o.kind === 'none') continue;
          expect(o.X ** BigInt(3) + run.A * o.X + run.B).toBe(c.Y * c.Y);
          expect(onCurve(e.curve, o.point)).toBe(true);
        }
    }
  });

  it('sees infinite order on rank-1 curves', () => {
    // 37a1: Y² = X³ − 1296X + 11664 has integral points, but none of finite order.
    const run = nagellLutzRun(getEntry('37a1').curve);
    expect(run.torsion).toEqual([{ point: null, order: 1 }]);
    expect(run.candidates.some((c) => c.outcomes.some((o) => o.kind === 'infinite'))).toBe(true);
  });

  it('maps short-model points back to the original equation', () => {
    const E = getEntry('11a1').curve;
    for (const t of nagellLutzRun(E).torsion.slice(1)) expect(onCurve(E, t.point)).toBe(true);
    // (5, 5) on 11a1 has X = 36·5 + 3b₂ = 168 and Y = 108(2·5 + 1) = 1188.
    expect(samePoint(fromShortModel(E, BigInt(168), BigInt(1188)), rpoint(5, 5))).toBe(true);
  });

  it('handles j = 0 curves and large coefficients, where torsionPoints misses points', () => {
    // y² + y = x³ (27a3): ℤ/3. y² = x³ + 1: ℤ/6. Both have A = 0.
    expect(nagellLutzRun(curve(0, 0, 1, 0, 0)).torsion).toHaveLength(3);
    expect(nagellLutzRun(curve(0, 0, 0, 0, 1)).torsion).toHaveLength(6);
    // A member of the ℤ/2 × ℤ/8 family with |c₆| beyond 2⁵³.
    const run = nagellLutzRun(curve(449, -85260, -1193640, 0, 0));
    expect(torsionStructure(run.torsion)).toEqual([2, 8]);
  });

  it('refuses a singular curve, and a curve with no torsion returns only O', () => {
    expect(() => nagellLutzRun(curve(0, 0, 0, 0, 0))).toThrow();
    expect(() => nagellLutzRun(curve(0, 1, 0, 0, 0))).toThrow(); // y² = x³ + x², a node
    expect(nagellLutzRun(getEntry('5077a1').curve).torsion).toEqual([{ point: null, order: 1 }]);
  });

  it('torsion points are whole, except that points of order 2, 4 or 8 may have 4x and 8y whole', () => {
    const curves = [...CATALOGUE.map((e) => e.curve), ...FAMILIES.flatMap((f) => familyMembers(f).map((m) => m.curve))];
    let fractional = 0;
    for (const E of curves) {
      for (const t of nagellLutzRun(E).torsion) {
        if (t.point === null) continue;
        const whole = isInteger(t.point.x) && isInteger(t.point.y);
        if (whole) continue;
        fractional++;
        expect([2, 4, 8]).toContain(t.order);
        expect(valuationQ(t.point.x, 2)).toBeGreaterThanOrEqual(-2);
        expect(valuationQ(t.point.y, 2)).toBeGreaterThanOrEqual(-3);
        expect(t.point.x.den % BigInt(2)).toBe(BigInt(0));
      }
    }
    expect(fractional).toBeGreaterThan(0); // 15a1’s (−13/4, 9/8), for one
  });
});

describe('the bound from reduction', () => {
  const primes = primesUpTo(100);
  it('the Nagell–Lutz order divides #E(𝔽_p) for every good odd p < 100, on every catalogue curve', () => {
    for (const e of CATALOGUE) {
      const order = nagellLutzRun(e.curve).torsion.length;
      const rows = reductionTable(e.curve, primes, order);
      expect(rows.length).toBeGreaterThan(15);
      for (const r of rows) {
        expect(r.p).not.toBe(2);
        expect(e.conductor % r.p).not.toBe(0);
        expect(r.count).toBe(countPoints(e.curve, r.p));
        expect(r.divides).toBe(true);
      }
      expect(rows[rows.length - 1].gcd % order).toBe(0);
    }
  });
  it('the gcd shrinks and usually lands on the torsion order, but is only a bound', () => {
    const rows = reductionTable(getEntry('11a1').curve, primes);
    for (let i = 1; i < rows.length; i++) expect(rows[i - 1].gcd % rows[i].gcd).toBe(0);
    expect(rows[rows.length - 1].gcd).toBe(5);
    expect(last(reductionTable(getEntry('15a1').curve, primes)).gcd).toBe(8);
    // 11a2 has the same point counts as 11a1 (isogenous) but no torsion: the gcd is still 5.
    const a2 = reductionTable(getEntry('11a2').curve, primes);
    expect(last(a2).gcd).toBe(5);
    expect(nagellLutzRun(getEntry('11a2').curve).torsion).toHaveLength(1);
  });
  it('agrees with the gcd in the torsion module', () => {
    for (const e of CATALOGUE.slice(0, 8)) {
      const rows = reductionTable(e.curve, primesUpTo(60));
      expect(last(rows).gcd).toBe(torsionBoundFromReduction(e.curve, 60));
    }
  });
});
