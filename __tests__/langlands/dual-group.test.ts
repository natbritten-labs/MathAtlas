import { describe, expect, it } from 'vitest';
import { getCurve, traceOfFrobenius } from '@/lib/langlands/elliptic';
import { ramanujanTau } from '@/lib/langlands/qseries';
import { chebyshevU } from '@/lib/langlands/satotate';
import {
  A1_DATA,
  DUAL_PAIRS,
  FORMS,
  KIM_SARNAK_EXPONENT,
  ROOT_SYSTEM_IDS,
  SATAKE_GROUPS,
  TRANSFERS,
  applyTransfer,
  cabs,
  cartanMatrix,
  characteristicCoefficients,
  classify,
  completeHomogeneous,
  coroot,
  determinantOf,
  dirichletCoefficients,
  dualA1Datum,
  dualRootSystem,
  dynkin,
  formClasses,
  fundamentalRepresentatives,
  getSatakeGroup,
  identifyA1Datum,
  isLongRoot,
  localLFactor,
  lrsExponent,
  pairing,
  polygonArea,
  positiveRoots,
  reflect,
  rootSystem,
  satakeAngle,
  satakeWeylGroup,
  similarityToDual,
  simpleCoordinates,
  squeezeAnnulus,
  squeezeExponent,
  standardEigenvalues,
  symmetricPowerTransfer,
  tensorTransfer,
  torusOrbit,
  traceOf,
  unitClass,
  weylGroup,
  weylOrbit,
  type Complex,
  type RootSystemId,
  type Vec2,
} from '@/lib/langlands/dual-group';

const ROOT_COUNTS: Record<RootSystemId, number> = { A1xA1: 4, A2: 6, B2: 8, C2: 8, G2: 12 };
const WEYL_ORDERS: Record<RootSystemId, number> = { A1xA1: 4, A2: 6, B2: 8, C2: 8, G2: 12 };

const has = (list: readonly Vec2[], v: Vec2) => list.some((u) => Math.hypot(u[0] - v[0], u[1] - v[1]) < 1e-7);
const transpose = (m: number[][]) => [
  [m[0][0], m[1][0]],
  [m[0][1], m[1][1]],
];
const relabel = (m: number[][]) => [
  [m[1][1], m[1][0]],
  [m[0][1], m[0][0]],
];

/** Whether two lists of complex numbers are the same multiset. */
function sameMultiset(a: readonly Complex[], b: readonly Complex[]): boolean {
  if (a.length !== b.length) return false;
  const left = [...b];
  for (const x of a) {
    const i = left.findIndex((y) => Math.hypot(x.re - y.re, x.im - y.im) < 1e-9);
    if (i < 0) return false;
    left.splice(i, 1);
  }
  return true;
}

describe('rank 2 root systems', () => {
  it.each(ROOT_SYSTEM_IDS)('%s has the right number of roots and is closed under its reflections', (id) => {
    const system = rootSystem(id);
    expect(system.type).toBe(id);
    expect(system.roots).toHaveLength(ROOT_COUNTS[id]);
    for (const alpha of system.roots) {
      expect(has(system.roots, [-alpha[0], -alpha[1]])).toBe(true);
      for (const beta of system.roots) expect(has(system.roots, reflect(beta, alpha))).toBe(true);
    }
  });

  it.each(ROOT_SYSTEM_IDS)('%s has a Weyl group of the right order', (id) => {
    const system = rootSystem(id);
    const group = weylGroup(system);
    expect(group).toHaveLength(WEYL_ORDERS[id]);
    // every element carries roots to roots
    for (const w of group) {
      for (const r of system.roots) {
        expect(has(system.roots, [w[0] * r[0] + w[1] * r[1], w[2] * r[0] + w[3] * r[1]])).toBe(true);
      }
    }
  });

  it.each(ROOT_SYSTEM_IDS)('%s: each coroot pairs to 2 with its root and to an integer with every root', (id) => {
    const system = rootSystem(id);
    for (const alpha of system.roots) {
      const check = coroot(alpha);
      expect(alpha[0] * check[0] + alpha[1] * check[1]).toBeCloseTo(2, 10);
      for (const beta of system.roots) {
        const n = pairing(beta, alpha);
        expect(Math.abs(n - Math.round(n))).toBeLessThan(1e-9);
        expect(Math.abs(n)).toBeLessThanOrEqual(3 + 1e-9);
      }
    }
  });

  it.each(ROOT_SYSTEM_IDS)('%s: half the roots are positive, with whole coordinates of one sign', (id) => {
    const system = rootSystem(id);
    expect(positiveRoots(system)).toHaveLength(ROOT_COUNTS[id] / 2);
    for (const r of system.roots) {
      const [m, n] = simpleCoordinates(system, r);
      expect(Math.abs(m - Math.round(m))).toBeLessThan(1e-9);
      expect(Math.abs(n - Math.round(n))).toBeLessThan(1e-9);
      expect(m * n).toBeGreaterThanOrEqual(-1e-9);
    }
  });

  it.each(ROOT_SYSTEM_IDS)('%s: dualising twice returns the original', (id) => {
    const system = rootSystem(id);
    const back = dualRootSystem(dualRootSystem(system));
    expect(back.type).toBe(id);
    expect(back.roots).toHaveLength(system.roots.length);
    for (const r of system.roots) expect(has(back.roots, r)).toBe(true);
    for (let i = 0; i < 2; i++) expect(has([back.simple[i]], system.simple[i])).toBe(true);
  });

  it.each(ROOT_SYSTEM_IDS)('%s: the Cartan matrix of the dual is the transpose', (id) => {
    const system = rootSystem(id);
    expect(cartanMatrix(dualRootSystem(system))).toEqual(transpose(cartanMatrix(system)));
  });

  it('has the standard Cartan matrices', () => {
    expect(cartanMatrix(rootSystem('A1xA1'))).toEqual([[2, 0], [0, 2]]);
    expect(cartanMatrix(rootSystem('A2'))).toEqual([[2, -1], [-1, 2]]);
    expect(cartanMatrix(rootSystem('B2'))).toEqual([[2, -2], [-1, 2]]);
    expect(cartanMatrix(rootSystem('C2'))).toEqual([[2, -1], [-2, 2]]);
    expect(cartanMatrix(rootSystem('G2'))).toEqual([[2, -1], [-3, 2]]);
  });

  it('exchanges B₂ and C₂ and keeps the other types', () => {
    expect(dualRootSystem(rootSystem('B2')).type).toBe('C2');
    expect(dualRootSystem(rootSystem('C2')).type).toBe('B2');
    expect(dualRootSystem(rootSystem('A2')).type).toBe('A2');
    expect(dualRootSystem(rootSystem('A1xA1')).type).toBe('A1xA1');
    expect(dualRootSystem(rootSystem('G2')).type).toBe('G2');
    // B₂ dualised is C₂ on the nose, and the two Cartan matrices differ by relabelling the nodes
    const dualB = dualRootSystem(rootSystem('B2'));
    const c = rootSystem('C2');
    for (const r of c.roots) expect(has(dualB.roots, r)).toBe(true);
    expect(relabel(cartanMatrix(rootSystem('B2')))).toEqual(cartanMatrix(c));
    // G₂ comes back as G₂ with the nodes relabelled
    const g = cartanMatrix(rootSystem('G2'));
    expect(relabel(cartanMatrix(dualRootSystem(rootSystem('G2'))))).toEqual(g);
    expect(classify(transpose(g))).toBe('G2');
  });

  it('turns long roots into short ones', () => {
    for (const id of ['B2', 'C2', 'G2'] as const) {
      const system = rootSystem(id);
      const dual = dualRootSystem(system);
      const long = system.roots.filter((r) => isLongRoot(system, r));
      expect(long).toHaveLength(system.roots.length / 2);
      for (const r of system.roots) expect(isLongRoot(dual, coroot(r))).toBe(!isLongRoot(system, r));
    }
    const a2 = rootSystem('A2');
    expect(a2.roots.some((r) => isLongRoot(a2, r))).toBe(false);
  });

  it('finds the turn and scale that carry each system onto its dual', () => {
    expect(similarityToDual(rootSystem('A2')).degrees).toBeCloseTo(0, 6);
    expect(similarityToDual(rootSystem('A2')).scale).toBeCloseTo(1, 9);
    expect(similarityToDual(rootSystem('A1xA1')).degrees).toBeCloseTo(0, 6);
    expect(similarityToDual(rootSystem('B2')).degrees).toBeCloseTo(45, 6);
    expect(similarityToDual(rootSystem('B2')).scale).toBeCloseTo(Math.SQRT2, 9);
    expect(similarityToDual(rootSystem('C2')).degrees).toBeCloseTo(45, 6);
    expect(similarityToDual(rootSystem('C2')).scale).toBeCloseTo(Math.SQRT1_2, 9);
    expect(similarityToDual(rootSystem('G2')).degrees).toBeCloseTo(30, 6);
    expect(similarityToDual(rootSystem('G2')).scale).toBeCloseTo(1 / Math.sqrt(3), 9);
  });

  it('draws the Dynkin diagram with its arrow towards the short root, flipped in the dual', () => {
    expect(dynkin(rootSystem('A1xA1'))).toEqual({ bonds: 0, arrowTo: null });
    expect(dynkin(rootSystem('A2'))).toEqual({ bonds: 1, arrowTo: null });
    expect(dynkin(rootSystem('B2'))).toEqual({ bonds: 2, arrowTo: 1 });
    expect(dynkin(rootSystem('C2'))).toEqual({ bonds: 2, arrowTo: 0 });
    expect(dynkin(rootSystem('G2'))).toEqual({ bonds: 3, arrowTo: 0 });
    expect(dynkin(dualRootSystem(rootSystem('G2')))).toEqual({ bonds: 3, arrowTo: 1 });
  });

  it('gives a generic point an orbit as large as the Weyl group, and a point on a mirror half of that', () => {
    for (const id of ROOT_SYSTEM_IDS) {
      const system = rootSystem(id);
      expect(weylOrbit(system, [0.731, 0.292])).toHaveLength(WEYL_ORDERS[id]);
      // a root is fixed by the reflection in the root perpendicular to it, when there is one
      expect(weylOrbit(system, [0, 0])).toHaveLength(1);
    }
    const b2 = rootSystem('B2');
    expect(weylOrbit(b2, [1, 1])).toHaveLength(4);
    expect(weylOrbit(rootSystem('A2'), rootSystem('A2').simple[0])).toHaveLength(6);
  });
});

describe('rank 1 root data', () => {
  it('has ⟨α, α^∨⟩ = 2 in every case', () => {
    for (const d of A1_DATA) {
      expect(d.root.reduce((sum, x, i) => sum + x * d.coroot[i], 0)).toBe(2);
      expect(identifyA1Datum(d.root, d.coroot)).toBe(d.name);
    }
  });

  it('exchanges SL₂ and PGL₂ and fixes GL₂', () => {
    const [sl2, pgl2, gl2] = A1_DATA;
    expect(dualA1Datum(sl2).name).toBe('PGL₂');
    expect(dualA1Datum(pgl2).name).toBe('SL₂');
    expect(dualA1Datum(gl2).name).toBe('GL₂');
    for (const d of A1_DATA) expect(dualA1Datum(dualA1Datum(d))).toEqual(d);
  });

  it('does not depend on the basis of the lattice, and rejects what is not a root datum', () => {
    // GL₂ in the basis (e₁, e₁ + e₂) of the characters and the dual basis of the cocharacters
    expect(identifyA1Datum([1, 0], [2, -1])).toBe('GL₂');
    expect(identifyA1Datum([2, 0], [1, 0])).toBe('SL₂ × GL₁');
    expect(identifyA1Datum([1, 0], [2, 0])).toBe('PGL₂ × GL₁');
    expect(identifyA1Datum([1], [1])).toBeNull();
    expect(identifyA1Datum([1], [1, 1])).toBeNull();
  });
});

describe('the table of dual pairs', () => {
  it('is closed under taking duals, with types B and C exchanged', () => {
    for (const pair of DUAL_PAIRS) {
      const back = DUAL_PAIRS.find((other) => other.group === pair.dual);
      expect(back?.dual ?? pair.group).toBe(pair.group);
      if (pair.picture) expect(ROOT_SYSTEM_IDS).toContain(pair.picture);
    }
    const sp = DUAL_PAIRS.find((pair) => pair.id === 'sp');
    expect(sp?.dual).toBe('SO_(2n+1)');
    expect(sp?.picture && dualRootSystem(rootSystem(sp.picture)).type).toBe('B2');
    const so = DUAL_PAIRS.find((pair) => pair.id === 'so-odd');
    expect(so?.picture && dualRootSystem(rootSystem(so.picture)).type).toBe('C2');
  });
});

describe('conjugacy classes in a dual group', () => {
  const generic: Vec2 = [0.9, 2.3];

  it('has Weyl groups of orders 2, 6, 8, 8, and generic orbits of the same size', () => {
    const orders = { GL2: 2, PGL3: 6, Sp4: 8, SO5: 8 };
    for (const group of SATAKE_GROUPS) {
      expect(satakeWeylGroup(group)).toHaveLength(orders[group.id]);
      expect(torusOrbit(group, generic)).toHaveLength(orders[group.id]);
    }
    // points on a mirror have smaller orbits
    expect(torusOrbit(getSatakeGroup('GL2'), [1, 1])).toHaveLength(1);
    expect(torusOrbit(getSatakeGroup('Sp4'), [1, 1])).toHaveLength(4);
    expect(torusOrbit(getSatakeGroup('Sp4'), [0, 0])).toHaveLength(1);
    expect(torusOrbit(getSatakeGroup('PGL3'), [1, 1])).toHaveLength(3);
  });

  it('gives every point of an orbit the same eigenvalues', () => {
    for (const group of SATAKE_GROUPS) {
      const base = standardEigenvalues(group, generic);
      for (const point of torusOrbit(group, generic)) {
        expect(sameMultiset(standardEigenvalues(group, point), base)).toBe(true);
      }
      // off the unit circle too: the Weyl group moves the radii along with the angles
      const rho: Vec2 = [0.3, -0.1];
      const offCircle = standardEigenvalues(group, generic, rho);
      for (const w of satakeWeylGroup(group)) {
        const phi: Vec2 = [w[0] * generic[0] + w[1] * generic[1], w[2] * generic[0] + w[3] * generic[1]];
        const r: Vec2 = [w[0] * rho[0] + w[1] * rho[1], w[2] * rho[0] + w[3] * rho[1]];
        expect(sameMultiset(standardEigenvalues(group, phi, r), offCircle)).toBe(true);
      }
    }
  });

  it('has a fundamental region of the right area holding one point of each generic orbit', () => {
    const torusArea = (2 * Math.PI) ** 2;
    let seed = 7;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed / 2147483647) * 2 * Math.PI;
    };
    for (const group of SATAKE_GROUPS) {
      expect(polygonArea(group.fundamental) * satakeWeylGroup(group).length).toBeCloseTo(torusArea, 9);
      for (let i = 0; i < 200; i++) {
        expect(fundamentalRepresentatives(group, [random(), random()])).toHaveLength(1);
      }
    }
  });

  it('puts each mirror on the fixed points of a reflection in the Weyl group', () => {
    for (const group of SATAKE_GROUPS) {
      const order = satakeWeylGroup(group).length;
      for (const mirror of group.mirrors) {
        // a point with m φ₁ + n φ₂ = period, otherwise generic
        const t = 0.37;
        const point: Vec2 =
          mirror.n !== 0 ? [t, (mirror.period - mirror.m * t) / mirror.n] : [mirror.period / mirror.m, t];
        expect(torusOrbit(group, point).length).toBe(order / 2);
      }
    }
  });

  it('gives Sp₄ and SO₅ classes closed under inversion with determinant 1', () => {
    for (const id of ['Sp4', 'SO5'] as const) {
      const group = getSatakeGroup(id);
      for (const rho of [[0, 0], [0.4, -0.2]] as Vec2[]) {
        const eigenvalues = standardEigenvalues(group, generic, rho);
        expect(eigenvalues).toHaveLength(id === 'Sp4' ? 5 : 4);
        const inverses = eigenvalues.map((z) => {
          const n = z.re * z.re + z.im * z.im;
          return { re: z.re / n, im: -z.im / n };
        });
        expect(sameMultiset(eigenvalues, inverses)).toBe(true);
        const det = determinantOf(eigenvalues);
        expect(det.re).toBeCloseTo(1, 10);
        expect(det.im).toBeCloseTo(0, 10);
      }
    }
    // the dual of Sp₄ is SO₅: the eigenvalue 1 is always there
    const one = standardEigenvalues(getSatakeGroup('Sp4'), generic, [0.3, 0.2])[2];
    expect(one).toEqual({ re: 1, im: 0 });
  });

  it('gives SL₃ classes determinant 1 and GL₂ classes the two numbers a and b', () => {
    const det = determinantOf(standardEigenvalues(getSatakeGroup('PGL3'), generic, [0.2, 0.1]));
    expect(det.re).toBeCloseTo(1, 10);
    expect(det.im).toBeCloseTo(0, 10);
    const [a, b] = standardEigenvalues(getSatakeGroup('GL2'), generic);
    expect(a.re).toBeCloseTo(Math.cos(0.9), 12);
    expect(b.im).toBeCloseTo(Math.sin(2.3), 12);
    // on the compact torus every eigenvalue has absolute value 1
    for (const group of SATAKE_GROUPS) {
      for (const z of standardEigenvalues(group, generic)) expect(cabs(z)).toBeCloseTo(1, 12);
    }
  });

  it('multiplies out det(1 − AX) and inverts it to the local L-factor', () => {
    for (const group of SATAKE_GROUPS) {
      const eigenvalues = standardEigenvalues(group, generic, [0.1, -0.05]);
      const c = characteristicCoefficients(eigenvalues);
      expect(c).toHaveLength(eigenvalues.length + 1);
      expect(c[0]).toEqual({ re: 1, im: 0 });
      const trace = traceOf(eigenvalues);
      expect(c[1].re).toBeCloseTo(-trace.re, 10);
      expect(c[1].im).toBeCloseTo(-trace.im, 10);
      const det = determinantOf(eigenvalues);
      const sign = eigenvalues.length % 2 === 0 ? 1 : -1;
      expect(c[eigenvalues.length].re).toBeCloseTo(sign * det.re, 10);
      // evaluate the polynomial at X = p^(−s) and compare with the product
      const p = 7;
      const s = 1.5;
      const x = p ** -s;
      let re = 0;
      let im = 0;
      c.forEach((coefficient, i) => {
        re += coefficient.re * x ** i;
        im += coefficient.im * x ** i;
      });
      const factor = localLFactor(eigenvalues, p, s);
      expect(factor.re * re - factor.im * im).toBeCloseTo(1, 10);
      expect(factor.re * im + factor.im * re).toBeCloseTo(0, 10);
      // and with the geometric series Σ h_m X^m
      const h = completeHomogeneous(eigenvalues, 60);
      const series = h.reduce((sum, term, m) => sum + term.re * x ** m, 0);
      expect(series).toBeCloseTo(factor.re, 9);
    }
  });

  it('reproduces the Euler factor 1 − a_p p^(−s) + p^(1−2s) of an elliptic curve', () => {
    const E = getCurve('11a').curve;
    for (const p of [2, 3, 5, 7, 13]) {
      const ap = traceOfFrobenius(E, p);
      const theta = satakeAngle(ap, p);
      const eigenvalues = standardEigenvalues(getSatakeGroup('GL2'), [theta, -theta]);
      // the unitary variable s corresponds to the classical s + 1/2
      const s = 1.2;
      const classical = 1 / (1 - ap * p ** -(s + 0.5) + p * p ** (-2 * (s + 0.5)));
      expect(localLFactor(eigenvalues, p, s).re).toBeCloseTo(classical, 10);
      expect(localLFactor(eigenvalues, p, s).im).toBeCloseTo(0, 10);
    }
  });
});

describe('Satake parameters of forms on GL₂', () => {
  it('reads the classes of 11a and 37a off counted points', () => {
    for (const id of ['11a', '37a'] as const) {
      const E = getCurve(id).curve;
      const classes = formClasses(id, 100);
      expect(classes).toHaveLength(25);
      for (const c of classes) {
        expect(c.ap).toBe(traceOfFrobenius(E, c.p));
        if (c.p === Number(id.slice(0, 2))) {
          expect(c.theta).toBeNull();
        } else {
          expect(c.theta).not.toBeNull();
          expect(2 * Math.sqrt(c.p) * Math.cos(c.theta!)).toBeCloseTo(c.ap, 9);
          expect(traceOf(unitClass(c.theta!)).re).toBeCloseTo(c.trace, 9);
        }
      }
    }
    expect(formClasses('11a', 20).map((c) => c.ap)).toEqual([-2, -1, 1, -2, 1, 4, -2, 0]);
    expect(formClasses('37a', 20).map((c) => c.ap)).toEqual([-2, -3, -2, -1, -5, -2, 0, 0]);
  });

  it('reads the classes of Δ off τ(p), inside the Ramanujan bound', () => {
    const tau = ramanujanTau(100);
    const classes = formClasses('Delta', 100);
    expect(classes.slice(0, 4).map((c) => c.ap)).toEqual([-24, 252, 4830, -16744]);
    for (const c of classes) {
      expect(c.ap).toBe(Number(tau[c.p]));
      expect(Math.abs(c.trace)).toBeLessThan(2);
      expect(2 * c.p ** 5.5 * Math.cos(c.theta!)).toBeCloseTo(c.ap, 3);
    }
    expect(FORMS.map((f) => f.weight)).toEqual([2, 2, 12]);
  });
});

describe('functoriality', () => {
  const angles = [0.3, 1.1, 1.5707, 2.6];

  it('sends a class to k + 1 eigenvalues whose sum is the Chebyshev polynomial U_k', () => {
    for (const theta of angles) {
      for (let k = 1; k <= 8; k++) {
        const image = symmetricPowerTransfer(unitClass(theta), k);
        expect(image).toHaveLength(k + 1);
        const trace = traceOf(image);
        expect(trace.re).toBeCloseTo(chebyshevU(k, Math.cos(theta)), 9);
        expect(trace.im).toBeCloseTo(0, 9);
        // the eigenvalues are e^(i(k − 2j)θ)
        image.forEach((z, j) => {
          expect(z.re).toBeCloseTo(Math.cos((k - 2 * j) * theta), 9);
          expect(z.im).toBeCloseTo(Math.sin((k - 2 * j) * theta), 9);
        });
        const det = determinantOf(image);
        expect(det.re).toBeCloseTo(1, 9);
      }
    }
  });

  it('multiplies traces under the tensor product', () => {
    for (const theta of angles) {
      for (const phi of angles) {
        const image = tensorTransfer(unitClass(theta), unitClass(phi));
        expect(image).toHaveLength(4);
        expect(traceOf(image).re).toBeCloseTo(4 * Math.cos(theta) * Math.cos(phi), 9);
        expect(traceOf(image).im).toBeCloseTo(0, 9);
      }
    }
    // a class tensored with itself is its symmetric square plus the trivial class
    const self = tensorTransfer(unitClass(0.7), unitClass(0.7));
    expect(sameMultiset(self, [...symmetricPowerTransfer(unitClass(0.7), 2), { re: 1, im: 0 }])).toBe(true);
  });

  it('routes each map in the table to the right transfer', () => {
    expect(TRANSFERS.map((t) => t.id)).toEqual(['sym2', 'sym3', 'sym4', 'tensor']);
    const a = unitClass(0.8);
    const b = unitClass(1.9);
    expect(applyTransfer('sym2', a)).toHaveLength(3);
    expect(applyTransfer('sym3', a)).toHaveLength(4);
    expect(applyTransfer('sym4', a)).toHaveLength(5);
    expect(sameMultiset(applyTransfer('tensor', a, b), tensorTransfer(a, b))).toBe(true);
    expect(() => applyTransfer('tensor', a)).toThrow();
  });

  it('builds the transferred Dirichlet series: for Sym² the coefficient at p is a_p²/p − 1', () => {
    const classes = new Map(formClasses('11a', 200).map((c) => [c.p, c]));
    const classAt = (p: number) => {
      const c = classes.get(p);
      return c && c.theta !== null ? applyTransfer('sym2', unitClass(c.theta)) : null;
    };
    const b = dirichletCoefficients(classAt, 200);
    expect(b[1]).toBe(1);
    for (const c of classes.values()) {
      if (c.theta === null) expect(b[c.p]).toBeNull();
      else expect(b[c.p]).toBeCloseTo((c.ap * c.ap) / c.p - 1, 9);
    }
    // multiplicative on coprime arguments, null on multiples of the bad prime
    expect(b[6]).toBeCloseTo(b[2]! * b[3]!, 9);
    expect(b[35]).toBeCloseTo(b[5]! * b[7]!, 9);
    expect(b[22]).toBeNull();
    // at p² the coefficient is h₂ = the trace of Sym² of the image
    const theta = classes.get(3)!.theta!;
    const h = completeHomogeneous(applyTransfer('sym2', unitClass(theta)), 2);
    expect(b[9]).toBeCloseTo(h[2].re, 9);
  });

  it('recovers the original coefficients a(n)/√n from the classes themselves', () => {
    const E = getCurve('37a').curve;
    const classes = new Map(formClasses('37a', 60).map((c) => [c.p, c]));
    const b = dirichletCoefficients((p) => {
      const c = classes.get(p);
      return c && c.theta !== null ? unitClass(c.theta) : null;
    }, 60);
    // a(4) = a(2)² − 2 and a(9) = a(3)² − 3 for a weight 2 form
    const a2 = traceOfFrobenius(E, 2);
    const a3 = traceOfFrobenius(E, 3);
    expect(b[4]! * 2).toBeCloseTo(a2 * a2 - 2, 9);
    expect(b[9]! * 3).toBeCloseTo(a3 * a3 - 3, 9);
    expect(b[6]! * Math.sqrt(6)).toBeCloseTo(a2 * a3, 9);
  });

  it('gives the tensor product the coefficient a_p b_p at p, in the unitary normalisation', () => {
    const f = new Map(formClasses('11a', 50).map((c) => [c.p, c]));
    const g = new Map(formClasses('Delta', 50).map((c) => [c.p, c]));
    const b = dirichletCoefficients((p) => {
      const x = f.get(p);
      const y = g.get(p);
      if (!x || !y || x.theta === null || y.theta === null) return null;
      return applyTransfer('tensor', unitClass(x.theta), unitClass(y.theta));
    }, 50);
    for (const p of [2, 3, 5, 7, 13, 47]) expect(b[p]).toBeCloseTo(f.get(p)!.trace * g.get(p)!.trace, 9);
    expect(b[11]).toBeNull();
  });
});

describe('the squeeze', () => {
  it('has the Luo–Rudnick–Sarnak exponents and the bounds they give for symmetric powers', () => {
    expect(lrsExponent(2)).toBeCloseTo(0.3, 12);
    expect(lrsExponent(3)).toBeCloseTo(0.4, 12);
    expect(squeezeExponent(1)).toBeCloseTo(0.3, 12);
    expect(squeezeExponent(2)).toBeCloseTo(0.2, 12);
    expect(squeezeExponent(3)).toBeCloseTo(0.147, 3);
    expect(squeezeExponent(3)).toBeCloseTo(15 / 102, 12);
    expect(squeezeExponent(4)).toBeCloseTo(0.115, 3);
    expect(squeezeExponent(4)).toBeCloseTo(3 / 26, 12);
  });

  it('decreases strictly to 0 and passes the Kim–Sarnak exponent only after Sym⁴', () => {
    for (let k = 1; k < 400; k++) {
      expect(squeezeExponent(k + 1)).toBeLessThan(squeezeExponent(k));
      expect(squeezeExponent(k)).toBeGreaterThan(0);
      expect(squeezeExponent(k)).toBeLessThan(1 / (2 * k));
    }
    expect(squeezeExponent(100000)).toBeLessThan(1e-5);
    expect(KIM_SARNAK_EXPONENT).toBe(7 / 64);
    expect(squeezeExponent(4)).toBeGreaterThan(KIM_SARNAK_EXPONENT);
    expect(squeezeExponent(5)).toBeLessThan(KIM_SARNAK_EXPONENT);
  });

  it('turns an exponent into an annulus around the unit circle', () => {
    const { inner, outer } = squeezeAnnulus(5, squeezeExponent(2));
    expect(outer).toBeCloseTo(5 ** 0.2, 12);
    expect(inner * outer).toBeCloseTo(1, 12);
    expect(squeezeAnnulus(7, 0)).toEqual({ inner: 1, outer: 1 });
  });
});
