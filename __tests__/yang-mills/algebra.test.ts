import { describe, expect, it } from 'vitest';
import { makeRng } from '@/lib/qft/numerics';
import { cartanMatrix, coxeterProjection, groupFacts, positiveRoots, RANKS, type Family } from '@/lib/yang-mills/groups';
import { fixLink, gridFluxes, loopCount, loopGain, makeGaugeGrid, makeRingField, rateBetween, redenominate, ringEnergy, ringFlux, ringSpectrum, transformRing, wrapAngle } from '@/lib/yang-mills/gauge-graph';
import { angleOf, cross, exp, inverse, log, mul, norm, rotate, type Vec3 } from '@/lib/yang-mills/su2';
import { act3, dagger3, distance3, GELL_MANN, identity3, mul3, structureConstants, su3Link, trace3 } from '@/lib/yang-mills/su3';

describe('compact simple groups', () => {
  it('finds the known dimensions, centres and dual Coxeter numbers', () => {
    const known: [Family, number, number, number, number][] = [
      ['A', 1, 3, 2, 2], ['A', 2, 8, 3, 3], ['A', 7, 63, 8, 8], ['B', 2, 10, 2, 3], ['B', 3, 21, 2, 5], ['C', 3, 21, 2, 4], ['C', 5, 55, 2, 6],
      ['D', 4, 28, 4, 6], ['D', 7, 91, 4, 12], ['E', 6, 78, 3, 12], ['E', 7, 133, 2, 18], ['E', 8, 248, 1, 30], ['F', 4, 52, 1, 9], ['G', 2, 14, 1, 4],
    ];
    for (const [f, r, dim, centre, h] of known) {
      const g = groupFacts(f, r);
      expect([g.name, g.dimension, g.centre, g.dualCoxeter]).toEqual([g.name, dim, centre, h]);
      expect(g.b0).toBeCloseTo((11 * h) / 3, 12);
    }
  });
  it('projects every root to a finite, non-collapsed, symmetric figure', () => {
    for (const f of Object.keys(RANKS) as Family[]) for (const r of RANKS[f]) {
      const pts = coxeterProjection(f, r);
      expect(pts).toHaveLength(2 * positiveRoots(cartanMatrix(f, r)).length);
      for (const p of pts) expect(Number.isFinite(p.x + p.y)).toBe(true);
      if (r > 1) {
        // The Coxeter plane treats x and y alike.
        const xx = pts.reduce((s, p) => s + p.x * p.x, 0);
        const yy = pts.reduce((s, p) => s + p.y * p.y, 0);
        expect(xx / yy).toBeCloseTo(1, 6);
      }
    }
  });
});

describe('SU(2)', () => {
  const rng = makeRng(3);
  const v = (): Vec3 => [rng.gaussian(), rng.gaussian(), rng.gaussian()];
  it('inverts exp, covers rotations and brackets by the cross product', () => {
    for (let i = 0; i < 40; i++) {
      const a = v();
      const b = v();
      log(exp(a)).forEach((x, k) => expect(x).toBeCloseTo(a[k], 9));
      const r1 = rotate(mul(exp(a), exp(b)), [1, 2, 3]);
      const r2 = rotate(exp(a), rotate(exp(b), [1, 2, 3]));
      r1.forEach((x, k) => expect(x).toBeCloseTo(r2[k], 10));
      expect(norm(rotate(exp(a), b))).toBeCloseTo(norm(b), 10);
    }
    const [a, b] = [v(), v()];
    const e = 1e-3;
    const c = mul(mul(exp([a[0] * e, a[1] * e, a[2] * e]), exp([b[0] * e, b[1] * e, b[2] * e])), mul(exp([-a[0] * e, -a[1] * e, -a[2] * e]), exp([-b[0] * e, -b[1] * e, -b[2] * e])));
    log(c).forEach((x, k) => expect(x / (e * e)).toBeCloseTo(cross(a, b)[k], 1));
    expect(angleOf(mul(exp(a), inverse(exp(a))))).toBeCloseTo(0, 6);
    // A full turn is −1, two are the identity.
    expect(exp([2 * Math.PI, 0, 0])[0]).toBeCloseTo(-1, 12);
    rotate(exp([Math.PI / 2, 0, 0]), [0, 1, 0]).forEach((x, k) => expect(x).toBeCloseTo([0, 0, 1][k], 12));
  });
});

describe('SU(3)', () => {
  it('has unitary links, normalised generators and the textbook structure constants', () => {
    const u = su3Link([1, 2, -0.5, 4, 0.3, -2, 1.1, 3]);
    expect(distance3(mul3(u, dagger3(u)), identity3())).toBeLessThan(1e-12);
    const v = act3(u, [1, 0, 0, 2, 0.5, 0]);
    expect(v.reduce((s, x) => s + x * x, 0)).toBeCloseTo(5.25, 10);
    GELL_MANN.forEach((a, i) => GELL_MANN.forEach((b, j) => expect(trace3(mul3(a, b))[0]).toBeCloseTo(i === j ? 2 : 0, 12)));
    const f = structureConstants();
    expect(f[0][1][2]).toBeCloseTo(1, 12);
    expect(f[0][3][6]).toBeCloseTo(0.5, 12);
    expect(f[0][4][5]).toBeCloseTo(-0.5, 12);
    expect(f[3][4][7]).toBeCloseTo(Math.sqrt(3) / 2, 12);
    // f_acd f_bcd = 3 δ_ab: the gluons' Casimir.
    for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) {
      let s = 0;
      for (let c = 0; c < 8; c++) for (let d = 0; d < 8; d++) s += f[a][c][d] * f[b][c][d];
      expect(s).toBeCloseTo(a === b ? 3 : 0, 10);
    }
  });
});

describe('gauge freedom on graphs', () => {
  it('keeps loop gains when a currency is changed, and moves the rates', () => {
    const trades = [{ from: 0, to: 1, rate: 2 }, { from: 1, to: 2, rate: 3 }, { from: 2, to: 0, rate: 0.2 }];
    const t = redenominate(redenominate(trades, 1, 10), 0, 0.5);
    expect(rateBetween(t, 0, 1)).toBeCloseTo(40, 10);
    expect(loopGain(t, [0, 1, 2])).toBeCloseTo(1.2, 12);
    expect(loopGain(t, [2, 1, 0])).toBeCloseTo(1 / 1.2, 12);
    expect(rateBetween(t, 0, 3)).toBeNaN();
  });
  it('keeps covariant energy, flux and spectrum on the ring; the naive energy changes', () => {
    const f = makeRingField(12, 1.1);
    const rng = makeRng(1);
    const t = transformRing(f, Float64Array.from({ length: 12 }, () => 6 * rng.uniform()));
    expect(ringEnergy(t, true)).toBeCloseTo(ringEnergy(f, true), 10);
    expect(Math.abs(ringEnergy(t, false) - ringEnergy(f, false))).toBeGreaterThan(0.5);
    expect(ringFlux(t)).toBeCloseTo(1.1, 10);
    const a = ringSpectrum(f);
    ringSpectrum(t).forEach((e, i) => expect(e).toBeCloseTo(a[i], 8));
    const exact = Array.from({ length: 12 }, (_, k) => 2 - 2 * Math.cos((2 * Math.PI * k + 1.1) / 12)).sort((x, y) => x - y);
    a.forEach((e, i) => expect(e).toBeCloseTo(exact[i], 8));
  });
  it('can fix exactly a spanning tree and leaves the fluxes alone', () => {
    let g = makeGaugeGrid(5, 4, makeRng(9));
    const before = gridFluxes(g);
    let fixed = 0;
    for (let k = 0; k < g.links.length; k++) {
      const r = fixLink(g, k);
      g = r.grid;
      if (r.done) fixed++;
    }
    expect(fixed).toBe(19);
    expect(g.links.length - fixed).toBe(loopCount(g.links.length, 20));
    expect(before).toHaveLength(12);
    gridFluxes(g).forEach((x, i) => expect(wrapAngle(x - before[i])).toBeCloseTo(0, 9));
    g.links.forEach((l, i) => g.fixed[i] && expect(l.angle).toBeCloseTo(0, 9));
  });
});
