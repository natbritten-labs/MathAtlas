import { describe, expect, it } from 'vitest';
import {
  fiberGenus,
  fiberMesh,
  fromSphere,
  milnorF,
  monodromyOrder,
  rotatePages,
  toSphere,
  torusKnotCurve,
} from '@/lib/topology/milnorFiber';

const KNOTS = [
  { p: 2, q: 3 },
  { p: 2, q: 5 },
  { p: 3, q: 4 },
];

function eulerCharacteristic(indices: Uint32Array, vertices: number) {
  const edges = new Set<number>();
  for (let t = 0; t < indices.length; t += 3) {
    for (let k = 0; k < 3; k++) {
      const a = indices[t + k];
      const b = indices[t + ((k + 1) % 3)];
      edges.add(Math.min(a, b) * 1e6 + Math.max(a, b));
    }
  }
  return vertices - edges.size + indices.length / 3;
}

const argF = (x: number, y: number, z: number, knot: { p: number; q: number }) => {
  const [a, b] = toSphere(x, y, z, knot.q);
  const f = milnorF(a, b, knot);
  return Math.atan2(f[1], f[0]);
};

describe('Milnor fibration of torus knots', () => {
  it('stereographic projection round-trips', () => {
    const out = [0, 0, 0];
    const [z, w] = toSphere(0.3, -1.2, 0.7, 3);
    expect(z[0] ** 2 + z[1] ** 2 + w[0] ** 2 + w[1] ** 2).toBeCloseTo(1, 12);
    fromSphere(z, w, 3, out);
    expect(out[0]).toBeCloseTo(0.3, 12);
    expect(out[1]).toBeCloseTo(-1.2, 12);
    expect(out[2]).toBeCloseTo(0.7, 12);
  });

  it('the knot is where f vanishes', () => {
    for (const knot of KNOTS) {
      const c = torusKnotCurve(knot, 50);
      for (let i = 0; i < c.length; i += 3) {
        const [z, w] = toSphere(c[i], c[i + 1], c[i + 2], knot.q);
        expect(Math.hypot(...milnorF(z, w, knot))).toBeLessThan(1e-5);
      }
    }
  });

  it('each page is a surface of the right genus with one boundary circle', () => {
    for (const knot of KNOTS) {
      const m = fiberMesh(knot, 64, 3.4);
      expect(eulerCharacteristic(m.indices, m.positions.length / 3)).toBe(1 - 2 * fiberGenus(knot));
    }
    expect(fiberGenus({ p: 2, q: 3 })).toBe(1);
    expect(monodromyOrder({ p: 2, q: 3 })).toBe(6);
  });

  it('the mesh lies on page 0, apart from a fringe of cells along the knot', () => {
    const knot = KNOTS[0];
    const m = fiberMesh(knot, 64, 3.4);
    let onPage = 0;
    let total = 0;
    for (let v = 0; v < m.positions.length; v += 3) {
      const [z, w] = toSphere(m.positions[v], m.positions[v + 1], m.positions[v + 2], knot.q);
      if (Math.hypot(...milnorF(z, w, knot)) < 0.05) continue; // on the knot itself
      total++;
      if (Math.abs(argF(m.positions[v], m.positions[v + 1], m.positions[v + 2], knot)) < 0.2) onPage++;
    }
    expect(onPage / total).toBeGreaterThan(0.97);
  });

  it('the circle action turns the pages, and a full turn is the monodromy', () => {
    const knot = KNOTS[0];
    const m = fiberMesh(knot, 40, 3.4);
    const n = knot.p * knot.q;
    const out = new Float32Array(m.positions.length);
    for (const [phi, expected] of [
      [Math.PI / 2 / n, Math.PI / 2],
      [(2 * Math.PI) / n, 0],
    ]) {
      rotatePages(m.positions, out, phi, knot);
      for (let v = 0; v < out.length; v += 3 * 37) {
        // arg f advances by exactly pqφ (mod 2π) at every point.
        const shift = argF(out[v], out[v + 1], out[v + 2], knot) - argF(m.positions[v], m.positions[v + 1], m.positions[v + 2], knot);
        expect(Math.abs(Math.atan2(Math.sin(shift - expected), Math.cos(shift - expected)))).toBeLessThan(1e-4);
      }
    }
  });
});
