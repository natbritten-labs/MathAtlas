import { describe, expect, it } from 'vitest';
import { EPS0 } from '@/lib/electromagnetism/constants';
import { icosphere, meshFlux } from '@/lib/electromagnetism/flux';
import { fieldOfProfile } from '@/lib/electromagnetism/profile';
import { shellForce } from '@/lib/electromagnetism/shell';

const nC = 1e-9;

describe('Gauss’s law', () => {
  it('counts only the charge inside, whatever the shape', () => {
    const m = icosphere(3);
    for (let i = 0; i < m.vertices.length; i += 3) {
      const [x, y, z] = [m.vertices[i], m.vertices[i + 1], m.vertices[i + 2]];
      const r = 1 + 0.4 * Math.sin(3 * x + 1) * Math.cos(2 * y) + 0.2 * z;
      for (let k = 0; k < 3; k++) m.vertices[i + k] *= r;
    }
    const f = meshFlux(m, [{ p: [0.2, 0.1, 0], q: 2 * nC }, { p: [3, 0, 0], q: 50 * nC }]);
    expect((f.total * EPS0) / nC).toBeCloseTo(2, 5);
    expect(f.outward).toBeGreaterThan(f.total);
  });
  it('gives the textbook fields of a ball, a cylinder and a slab', () => {
    const R = 0.1;
    const rho = [1e-6, 1e-6, 1e-6, 1e-6, 1e-6];
    const reach = 0.2;
    const b = fieldOfProfile('ball', rho, R, reach, 40);
    expect(b.E[10]).toBeCloseTo((1e-6 * b.r[10]) / (3 * EPS0), 6);
    expect(b.E[40]).toBeCloseTo((1e-6 * R ** 3) / (3 * EPS0 * reach ** 2), 6);
    expect(fieldOfProfile('cylinder', rho, R, reach, 40).E[40]).toBeCloseTo((1e-6 * R * R) / (2 * EPS0 * reach), 6);
    expect(fieldOfProfile('slab', rho, R, reach, 40).E[40]).toBeCloseTo((1e-6 * R) / EPS0, 6);
  });
  it('finds no force inside a shell only for an inverse square', () => {
    for (const r of [0.1, 0.5, 0.95]) {
      expect(Math.abs(shellForce(r, 2))).toBeLessThan(1e-12);
      expect(shellForce(r, 2.3)).toBeLessThan(-1e-3);
      expect(shellForce(r, 1.7)).toBeGreaterThan(1e-3);
    }
    expect(shellForce(2, 2)).toBeCloseTo(0.25, 10);
    const direct = (r: number, n: number) => {
      let s = 0;
      const N = 100000;
      for (let i = 0; i < N; i++) {
        const u = -1 + (2 * (i + 0.5)) / N;
        s += (r - u) / (r * r + 1 - 2 * r * u) ** ((n + 1) / 2) / N;
      }
      return s;
    };
    for (const n of [1, 1.5, 3]) expect(shellForce(0.6, n)).toBeCloseTo(direct(0.6, n), 5);
  });
});
