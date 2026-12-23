import { describe, expect, it } from 'vitest';
import { circlePoint, onFermatCurve, searchPoints, smallestWholePoint, tangentChain, trichotomy } from '@/lib/fermat/curves';
import { FORM_BANK, curveData, matchCurve, toWeierstrass } from '@/lib/fermat/forms';
import { freyReport, hypotheticalLevel, normalise, stripLevel } from '@/lib/fermat/frey';
import { glueSurface } from '@/lib/fermat/gluing';
import { hasRationalThreeLine, integerRoots, irreducibilityWitness, switchReport } from '@/lib/fermat/galois';
import { CURVES } from '@/lib/langlands/elliptic';
import { genusX0 } from '@/lib/langlands/modularity';
import { gcdNumber } from '@/lib/abc/bigint';

const B = (n: number) => BigInt(n);
const key = (p: { u: bigint; v: bigint; w: bigint }) => `${p.u}/${p.w},${p.v}/${p.w}`;

describe('rational points', () => {
  it('sweeping reaches every circle point the search finds', () => {
    const swept = new Set<string>();
    for (let t = 1; t <= 12; t++) for (let s = 0; s <= t; s++) if (gcdNumber(s, t) === 1) swept.add(key(circlePoint(s, t)));
    for (const p of searchPoints(2, 1, 60)) if (p.u > B(0)) expect(swept.has(key(p)), key(p)).toBe(true);
  });

  it('n ≥ 3, D = 1: only the points with a zero coordinate', () => {
    for (const n of [3, 4, 5, 8]) expect(searchPoints(n, 1, 80).map(key).sort()).toEqual(['0/1,1/1', '1/1,0/1']);
  });

  it('finite is not zero: x⁴ + y⁴ = 17 has points', () => {
    expect(searchPoints(4, 17, 30).map(key).sort()).toEqual(['1/1,2/1', '2/1,1/1']);
  });

  it('tangents on x³ + y³ = 9 keep giving new points on the curve', () => {
    const chain = tangentChain({ u: B(2), v: B(1), w: B(1) }, 5);
    expect(chain).toHaveLength(5);
    for (const p of chain) expect(onFermatCurve(p, 3, 9)).toBe(true);
    expect(key(chain[1])).toBe('20/7,-17/7');
    expect(tangentChain({ u: B(1), v: B(1), w: B(1) }, 5)).toHaveLength(1);
    expect(smallestWholePoint(3, 9)).toMatchObject({ u: B(1), v: B(2) });
  });

  it('genus of degree 2, 3, 4, 5', () => {
    expect([2, 3, 4, 5].map((n) => trichotomy(n).genus)).toEqual([0, 1, 3, 6]);
  });
});

describe('curves and forms', () => {
  it('each catalogue curve with an eta product matches its own form and no other', () => {
    for (const c of CURVES) {
      const E = c.curve;
      const r = matchCurve([E.a1, E.a2, E.a3, E.a4, E.a6])!;
      expect(r.conductor).toBe(c.conductor);
      expect(r.winner?.level ?? null).toBe(c.eta ? c.conductor : null);
    }
    expect(FORM_BANK).toHaveLength(8);
    expect(matchCurve([0, 0, 0, 0, 0])).toBeNull();
  });
});

describe('the Frey curve', () => {
  it('discriminant 16(ABC)², and normal form is semistable with conductor rad(ABC)', () => {
    const r = freyReport(B(3), B(125))!;
    expect(r.disc).toBe(B(16) * B(3 * 125 * 128) ** B(2));
    const n = normalise(B(3), B(125));
    const s = freyReport(n.A, n.B)!;
    expect(s.normalised).toBe(true);
    expect(s.semistable).toBe(true);
    expect(s.conductor).toBe(B(30));
    expect(s.minimalDiscriminant).toBe((B(3 * 125 * 128) ** B(2)) / B(256));
    expect(freyReport(B(2), B(4))).toBeNull();
    expect(freyReport(B(2), B(-2))).toBeNull();
  });

  it('normalise keeps the three numbers up to one sign and puts the even one second', () => {
    for (let a = 1; a < 30; a++) for (let b = 1; b < 30; b++) {
      if (gcdNumber(a, b) !== 1) continue;
      const { A, B: E } = normalise(B(a), B(b));
      expect(((A % B(4)) + B(4)) % B(4)).toBe(B(3));
      expect(E % B(2)).toBe(B(0));
      const abs = (n: bigint) => (n < B(0) ? -n : n);
      expect([A, E, A + E].map((v) => Number(abs(v))).sort((x, y) => x - y)).toEqual([a, b, a + b].sort((x, y) => x - y));
      // Good or multiplicative at 2 once 16 divides the even number.
      if (E % B(16) === B(0)) expect(freyReport(A, E)!.semistable).toBe(true);
    }
  });

  it('a supposed solution always strips to level 2; a real sum keeps odd primes', () => {
    for (const p of [5, 7, 11, 13]) {
      const h = hypotheticalLevel(new Map([[2, 1], [3, 2], [7, 1], [11, 4]]), p);
      expect(h.level).toBe(B(2));
      expect(h.primes[0].exponent).toBe(2 * p - 8);
    }
    const n = normalise(B(3), B(125));
    expect(stripLevel(freyReport(n.A, n.B)!.local, 5).level).toBe(B(30));
    // 1 + 242 = 243 = 3⁵: the prime 3 is stripped for p = 5, the others stay.
    const m = normalise(B(1), B(242));
    const local = freyReport(m.A, m.B)!.local;
    expect(stripLevel(local, 5).primes.find((q) => q.prime === B(3))!.stripped).toBe(true);
  });
});

describe('the glued surface', () => {
  it('has the genus the closed formula gives, for every level to 90', () => {
    for (let N = 1; N <= 90; N++) expect(glueSurface(N).genus, `N = ${N}`).toBe(genusX0(N));
    expect(glueSurface(2).genus).toBe(0);
    expect(glueSurface(11).genus).toBe(1);
    expect(glueSurface(11).cusps.map((c) => c.length).sort((a, b) => a - b)).toEqual([1, 11]);
  });
});

describe('the 3–5 switch', () => {
  it('integer roots are exact', () => {
    // (x − 7)(x + 12)(x² + 1)
    expect(integerRoots([B(1), B(5), B(-83), B(5), B(-84)])).toEqual([B(-12), B(7)]);
    expect(integerRoots([B(1), B(0), B(1)])).toEqual([]);
  });

  it('exact 3-reducibility agrees with the witness test', () => {
    for (const c of CURVES) {
      const A = toWeierstrass([c.curve.a1, c.curve.a2, c.curve.a3, c.curve.a4, c.curve.a6]);
      expect(irreducibilityWitness(A, 3, 500).witness === null, c.label).toBe(hasRationalThreeLine(A));
    }
  });

  it('takes the expected route', () => {
    expect(switchReport(toWeierstrass([0, -1, 1, 0, 0]))!.route).toBe('three'); // 11a, 5-torsion
    expect(switchReport(toWeierstrass([0, -1, 1, 0, 0]))!.five.witness).toBeNull();
    const fourteen = switchReport(toWeierstrass([1, 0, 1, 4, -6]))!; // 3-torsion
    expect(fourteen).toMatchObject({ semistable: true, threeReducible: true, route: 'switch' });
    // Conductor 50 has a 15-isogeny: reducible at both, and not semistable.
    const fifty = switchReport(toWeierstrass([1, 0, 1, -1, -2]))!;
    expect(Number(fifty.conductor)).toBe(50);
    expect(fifty).toMatchObject({ semistable: false, route: 'outside' });
    expect(curveData(toWeierstrass([0, 0, 0, 0, 0]))).toBeNull();
  });

  it('no curve behind the four non-cusp points of X₀(15) is semistable', () => {
    // Cremona's 50a1–a4 and 50b1–b4: each of the four j-invariants occurs twice.
    const curves: [number, number, number, number, number][] = [
      [1, 0, 1, -1, -2], [1, 0, 1, -126, -552], [1, 0, 1, -76, 298], [1, 0, 1, 549, -2202],
      [1, 1, 1, -3, 1], [1, 1, 1, -13, -219], [1, 1, 1, -3138, -68969], [1, 1, 1, 22, -9],
    ];
    for (const c of curves) {
      const r = switchReport(toWeierstrass(c))!;
      expect(r, c.join()).toMatchObject({ conductor: B(50), semistable: false, threeReducible: true, route: 'outside' });
    }
  });
});
