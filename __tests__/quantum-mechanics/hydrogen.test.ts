import { describe, expect, it } from 'vitest';
import { angularDipole, dipoleAllowed, drawRadius, emissionRate, energy, lineWavelength, meanRadius, orbital, orbitalName, radial, radialDipole } from '@/lib/quantum-mechanics/hydrogen';
import { angularMatrices, multiply, realHarmonic, sphericalHarmonic, tiltedResults } from '@/lib/quantum-mechanics/angular';
import { airWavelength } from '@/lib/quantum-mechanics/units';
import { countNodes } from '@/lib/quantum-mechanics/line';
import { HYDROGEN_LINES } from '@/lib/quantum-mechanics/data/hydrogen-lines';

const simpson = (f: (x: number) => number, a: number, b: number, n: number) => {
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h);
  return (s * h) / 3;
};

describe('angular functions', () => {
  it('are orthonormal over the sphere', () => {
    const states = [[0, 0], [1, 0], [1, 1], [2, -1], [2, 1], [3, 2], [4, -3], [4, 0]];
    for (const [l, m] of states)
      for (const [p, q] of states) {
        let re = 0;
        for (let i = 0; i < 120; i++) {
          const c = -1 + (i + 0.5) / 60;
          for (let j = 0; j < 24; j++) {
            const f = (j * Math.PI) / 12;
            const a = sphericalHarmonic(l, m, c, f);
            const b = sphericalHarmonic(p, q, c, f);
            re += (a[0] * b[0] + a[1] * b[1]) * (1 / 60) * (Math.PI / 12);
          }
        }
        expect(re).toBeCloseTo(l === p && m === q ? 1 : 0, 2);
      }
  });
  it('match the first few written out', () => {
    expect(sphericalHarmonic(1, 0, 0.3, 1)[0]).toBeCloseTo(Math.sqrt(3 / (4 * Math.PI)) * 0.3, 12);
    expect(sphericalHarmonic(1, 1, 0, 0)[0]).toBeCloseTo(-Math.sqrt(3 / (8 * Math.PI)), 12);
    expect(sphericalHarmonic(2, 0, 0.4, 0)[0]).toBeCloseTo(Math.sqrt(5 / (16 * Math.PI)) * (3 * 0.16 - 1), 12);
    expect(realHarmonic(2, 2, 0, Math.PI / 4)).toBeCloseTo(0, 12);
  });
  it('have matrices with [Lx, Ly] = iLz and L² = j(j+1)', () => {
    for (const j of [0.5, 1, 1.5, 2, 3]) {
      const { x, y, z } = angularMatrices(j);
      const xy = multiply(x, y);
      const yx = multiply(y, x);
      const sq = [multiply(x, x), multiply(y, y), multiply(z, z)];
      const n = z.re.length;
      for (let a = 0; a < n; a++)
        for (let b = 0; b < n; b++) {
          expect(xy.im[a][b] - yx.im[a][b]).toBeCloseTo(z.re[a][b], 10);
          expect(xy.re[a][b] - yx.re[a][b]).toBeCloseTo(0, 10);
          expect(sq[0].re[a][b] + sq[1].re[a][b] + sq[2].re[a][b]).toBeCloseTo(a === b ? j * (j + 1) : 0, 10);
        }
    }
  });
  it('give tilted measurements that add to one, with mean m cos β', () => {
    for (const [j, m] of [[0.5, 0.5], [1, 0], [2, 1], [3, -2], [4, 4]])
      for (const b of [0, 0.4, 1.3, Math.PI / 2, 3]) {
        const p = tiltedResults(j, m, b);
        expect(p.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 10);
        expect(p.reduce((s, v, i) => s + v * (j - i), 0)).toBeCloseTo(m * Math.cos(b), 10);
      }
    expect(tiltedResults(0.5, 0.5, Math.PI / 3)[0]).toBeCloseTo(0.75, 12);
  });
});

describe('hydrogen', () => {
  it('has orthonormal radial functions with n − l − 1 nodes', () => {
    for (let l = 0; l < 4; l++)
      for (let n = l + 1; n <= 6; n++) {
        const b = drawRadius(n) * 1.6;
        for (let p = l + 1; p <= n; p++) expect(simpson((r) => radial(n, l, r) * radial(p, l, r) * r * r, 0, b, 4000)).toBeCloseTo(n === p ? 1 : 0, 4);
        const xs = Array.from({ length: 6000 }, (_, i) => radial(n, l, ((i + 1) * b) / 6000) * i);
        expect(countNodes(xs, 1e-6)).toBe(n - l - 1);
      }
  });
  it('has the known mean radii and mean inverse radii', () => {
    for (const [n, l] of [[1, 0], [2, 0], [2, 1], [3, 1], [4, 3], [6, 2]]) {
      const b = drawRadius(n) * 1.6;
      expect(simpson((r) => radial(n, l, r) ** 2 * r ** 3, 0, b, 6000) / meanRadius(n, l)).toBeCloseTo(1, 3);
      expect(simpson((r) => radial(n, l, r) ** 2 * r, 0, b, 6000)).toBeCloseTo(1 / (n * n), 4);
    }
  });
  it('keeps nearly everything inside the radius it is drawn to', () => {
    for (let n = 1; n <= 6; n++) for (let l = 0; l < n; l++) expect(simpson((r) => radial(n, l, r) ** 2 * r * r, 0, drawRadius(n), 4000)).toBeGreaterThan(0.99);
  });
  it('has orbitals that satisfy the Schrödinger equation', () => {
    const h = 0.01;
    for (const o of [{ n: 1, l: 0, m: 0, real: false }, { n: 2, l: 1, m: 1, real: false }, { n: 3, l: 2, m: -1, real: true }, { n: 4, l: 1, m: 0, real: false }]) {
      const at = (x: number, y: number, z: number) => orbital(o, x, y, z)[0];
      const [x, y, z] = [1.1, 0.7, 1.9];
      const lap = (at(x + h, y, z) + at(x - h, y, z) + at(x, y + h, z) + at(x, y - h, z) + at(x, y, z + h) + at(x, y, z - h) - 6 * at(x, y, z)) / (h * h);
      expect(-0.5 * lap - at(x, y, z) / Math.hypot(x, y, z)).toBeCloseTo((-0.5 / o.n ** 2) * at(x, y, z), 4);
    }
  });
  it('predicts the measured lines to a few parts in 100,000, and the ionisation energy', () => {
    for (const line of HYDROGEN_LINES) {
      const vac = lineWavelength(line.upper, line.lower);
      const predicted = line.medium === 'air' ? airWavelength(vac) : vac;
      expect(Math.abs(predicted / line.nm - 1)).toBeLessThan(2e-5);
    }
    expect(-energy(1)).toBeCloseTo(13.598434599702, 2);
    // Fine structure is what is missing: about α²/4 of the energy.
    expect(Math.abs(-energy(1) / 13.598434599702 - 1)).toBeLessThan(2e-5);
  });
  it('obeys the dipole selection rules, seen in the integrals themselves', () => {
    for (let l = 0; l <= 3; l++)
      for (let p = 0; p <= 3; p++)
        for (let m = -l; m <= l; m++)
          for (let q = -p; q <= p; q++) {
            const allowed = dipoleAllowed({ l, m }, { l: p, m: q });
            const d = angularDipole(l, m, p, q);
            if (allowed) expect(d).toBeGreaterThan(1e-3);
            else expect(d).toBeLessThan(1e-6);
          }
  });
  it('gives the known decay rates', () => {
    // 2p → 1s: ∫R r³ R = 1.2903 a₀, A = 6.2649 × 10⁸/s. NIST lists 6.2649e8 and, for 3d → 2p, 6.4651e7.
    expect(radialDipole(2, 1, 1, 0)).toBeCloseTo(1.2903, 3);
    expect(emissionRate(2, 1, 1, 0) / 6.2649e8).toBeCloseTo(1, 2);
    expect(emissionRate(3, 2, 2, 1) / 6.4651e7).toBeCloseTo(1, 2);
    expect(emissionRate(2, 0, 1, 0)).toBe(0);
  });
  it('names its orbitals', () => {
    expect(orbitalName({ n: 2, l: 1, m: 0, real: true })).toBe('2p_z');
    expect(orbitalName({ n: 3, l: 2, m: -2, real: false })).toBe('3d, m = −2');
    expect(orbitalName({ n: 4, l: 0, m: 0, real: true })).toBe('4s');
  });
});
