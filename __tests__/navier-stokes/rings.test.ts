import { describe, expect, it } from 'vitest';
import {
  across, carryRings, closedCurve, curveFlow, elliptic, ringFlow, ringPoints, thinRingSpeed, type Ring, type Vec3,
} from '@/lib/navier-stokes/rings';
import { FluidBox } from '@/lib/navier-stokes/fluid-box';

const length = (v: readonly number[]) => Math.hypot(...v);
const ring: Omit<Ring, 'x'> = { radius: 1, circulation: 3.6, core: 0.13 };
const circle = (n: number, at: Vec3 = [0, 0, 0], axis: Vec3 = [1, 0, 0], radius = 1) => closedCurve(ringPoints(at, axis, radius, n));

describe('a vortex ring', () => {
  it('has the right elliptic integrals', () => {
    // Abramowitz and Stegun, tables 17.1 and 17.2
    expect(elliptic(0).k).toBeCloseTo(Math.PI / 2, 12);
    expect(elliptic(0.5).k).toBeCloseTo(1.8540746773, 9);
    expect(elliptic(0.5).e).toBeCloseTo(1.3506438810, 9);
  });

  it('moves forward, the way its axis points, at the speed of the classical formula when it is thin', () => {
    for (const core of [0.05, 0.02, 0.01]) {
      const thin = { ...ring, core };
      const own = ringFlow(thin, 0, 1)[0];
      expect(own).toBeGreaterThan(0);
      expect(Math.abs(own / thinRingSpeed(thin) - 1)).toBeLessThan(2 * core);
    }
    // Lamb and Saffman: with a uniform core of radius c, V = Γ/(4πR) (ln(8R/c) − 1/4). The rounding e^(−3/4) c gives the same.
    const c = 0.03;
    const saffman = (3.6 / (4 * Math.PI)) * (Math.log(8 / c) - 0.25);
    expect(ringFlow({ ...ring, core: c * Math.exp(-0.75) }, 0, 1)[0] / saffman).toBeCloseTo(1, 2);
  });

  it('has the same flow from short straight pieces as from the closed form', () => {
    const pieces = circle(256);
    for (const p of [[0.3, 0.5, 0.2], [-0.4, 1.3, -0.6], [0.05, 0.9, 0.3], [1.4, 0, 0]] as Vec3[]) {
      const out = Math.hypot(p[1], p[2]);
      const [x, r] = ringFlow(ring, p[0], out);
      const u = curveFlow(pieces, ring.circulation, ring.core, p);
      expect(u[0]).toBeCloseTo(x, 2);
      expect(u[1]).toBeCloseTo(out ? (r * p[1]) / out : 0, 2);
      expect(u[2]).toBeCloseTo(out ? (r * p[2]) / out : 0, 2);
    }
  });

  it('neither makes nor loses water anywhere', () => {
    const pieces = circle(96, [0.1, 0, 0.2], [0, 0.6, 0.8]);
    const e = 1e-4;
    for (const p of [[0.2, 0.7, -0.3], [0.9, 0.1, 0.25], [0, 0, 0], [-0.5, -0.8, 0.9]] as Vec3[]) {
      let divergence = 0;
      let size = 0;
      for (let k = 0; k < 3; k++) {
        const at = (s: number) => curveFlow(pieces, 3.6, 0.13, p.map((v, i) => (i === k ? v + s * e : v)) as Vec3);
        const slope = at(1).map((v, i) => (v - at(-1)[i]) / (2 * e));
        divergence += slope[k];
        size += length(slope);
      }
      expect(Math.abs(divergence)).toBeLessThan(1e-5 * size);
    }
  });

  it('turns the right way round every axis', () => {
    for (const axis of [[1, 0, 0], [0, 1, 0], [0, 0, -1], [0.6, 0, 0.8]] as Vec3[]) {
      const [u, v] = across(axis);
      expect(length(u)).toBeCloseTo(1, 12);
      const turn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      turn.forEach((t, i) => expect(t).toBeCloseTo(axis[i], 12));
      const middle = curveFlow(circle(64, [0, 0, 0], axis), 3.6, 0.1, [0, 0, 0]);
      expect(middle[0] * axis[0] + middle[1] * axis[1] + middle[2] * axis[2]).toBeCloseTo(3.6 / 2 / (1 + 0.01) ** 1.5, 2);
    }
  });
});

/** The same rings as loops of points in space, each moved by the whole law of Biot and Savart. Nothing is assumed about symmetry. */
function carryLoops(loops: Vec3[][], circulations: number[], core: number, dt: number): Vec3[][] {
  const flow = (at: Vec3[][]) => {
    const curves = at.map(closedCurve);
    return at.map((loop) => loop.map((p) => {
      const sum: Vec3 = [0, 0, 0];
      curves.forEach((c, k) => curveFlow(c, circulations[k], core, p).forEach((v, i) => { sum[i] += v; }));
      return sum;
    }));
  };
  const moved = (by: Vec3[][], h: number) => loops.map((loop, k) => loop.map((p, j) => p.map((v, i) => v + h * by[k][j][i]) as Vec3));
  return moved(flow(moved(flow(loops), dt / 2)), dt);
}
const out = (loop: Vec3[]) => loop.reduce((s, p) => s + Math.hypot(p[1], p[2]), 0) / loop.length;
const along = (loop: Vec3[]) => loop.reduce((s, p) => s + p[0], 0) / loop.length;
/** π Σ Γ R², as the area of the loops: ½ Σ Γ ∮ p × dl, along x */
const impulse = (loops: Vec3[][], circulations: number[]) => loops.reduce((sum, loop, k) => sum + loop.reduce((s, p, j) => {
  const q = loop[(j + 1) % loop.length];
  return s + (circulations[k] / 2) * (p[1] * q[2] - p[2] * q[1]);
}, 0), 0);

describe('two rings on one axis', () => {
  it('leapfrog with the same period, and the same impulse, as loops in space', () => {
    const core = 0.15;
    let rings: Ring[] = [{ x: 0, ...ring, core }, { x: 0.6, ...ring, core }];
    let loops = [0, 0.6].map((x) => ringPoints([x, 0, 0], [1, 0, 0], 1, 96));
    const start = impulse(loops, [3.6, 3.6]);
    const dt = 0.02;
    // Each time one ring goes through the other, the two have changed parts
    const passes: { rings: number[]; loops: number[] } = { rings: [], loops: [] };
    const signs = { rings: -1, loops: -1 };
    const see = (who: 'rings' | 'loops', gap: number, t: number) => { if (gap * signs[who] < 0) { passes[who].push(t); signs[who] *= -1; } };
    for (let t = dt; t < 4 && !(passes.rings.length > 1 && passes.loops.length > 1); t += dt) {
      rings = carryRings(rings, dt);
      loops = carryLoops(loops, [3.6, 3.6], core, dt);
      see('rings', rings[0].x - rings[1].x, t);
      see('loops', along(loops[0]) - along(loops[1]), t);
    }
    const half = (t: number[]) => t[1] - t[0];
    expect(half(passes.rings)).toBeGreaterThan(0.1);
    expect(Math.abs(half(passes.loops) / half(passes.rings) - 1)).toBeLessThan(0.05);
    expect(impulse(loops, [3.6, 3.6]) / start).toBeCloseTo(1, 3);
    expect(rings.reduce((s, r) => s + r.circulation * r.radius ** 2, 0)).toBeCloseTo(7.2, 6);
  });

  it('spread without end when they meet head on, as loops in space do', () => {
    const core = 0.13;
    let rings: Ring[] = [{ x: -1, ...ring, core }, { x: 1, ...ring, circulation: -3.6, core }];
    let loops = [ringPoints([-1, 0, 0], [1, 0, 0], 1, 160), ringPoints([1, 0, 0], [1, 0, 0], 1, 160)];
    let before = 1;
    for (let i = 0; i < 75; i++) {
      rings = carryRings(rings, 0.03);
      loops = carryLoops(loops, [3.6, -3.6], core, 0.03);
      expect(rings[0].radius).toBeGreaterThan(before);
      before = rings[0].radius;
    }
    expect(rings[0].radius).toBeGreaterThan(1.8);
    expect(Math.abs(out(loops[0]) / rings[0].radius - 1)).toBeLessThan(0.03);
    expect(rings[0].x).toBeCloseTo(-rings[1].x, 9);
    expect(impulse(loops, [3.6, -3.6])).toBeCloseTo(0, 6);
  });
});

describe('the method of the graphics card, in a small box', () => {
  const launched = (strength = 3.6) => {
    const box = new FluidBox(32, 4);
    const curve = circle(64, [-0.5, 0, 0]);
    box.add((p) => curveFlow(curve, strength, 0.3, p));
    return box;
  };
  it('never lets the energy grow, and loses more of it in thicker water', () => {
    const left = [0.002, 0.03].map((nu) => {
      const box = launched();
      const start = box.energy();
      let last = start;
      for (let i = 0; i < 20; i++) {
        box.step(0.05, nu);
        const now = box.energy();
        expect(now).toBeLessThanOrEqual(last * (1 + 1e-9));
        last = now;
      }
      return last / start;
    });
    expect(left[1]).toBeLessThan(left[0]);
    expect(left[0]).toBeLessThan(1);
  }, 60_000);

  // Friction and a fast flow together can make the smallest motions grow, if they are not taken in the right order
  it('stays smooth in very thick water', () => {
    const box = launched(10);
    let last = box.energy();
    for (let i = 0; i < 20; i++) {
      box.step(0.1, 0.094);
      const now = box.energy();
      expect(now).toBeLessThan(last);
      last = now;
    }
    expect(box.squeezing()).toBeLessThan(0.05);
  }, 60_000);

  // This is why the room only works out one side of the crown
  it('keeps two equal rings that meet head on mirror images of each other', () => {
    const box = new FluidBox(32, 4);
    const rings = [-0.7, 0.7].map((x) => circle(64, [x, 0, 0]));
    box.add((p) => {
      const [u, v] = rings.map((c, k) => curveFlow(c, k ? -3.6 : 3.6, 0.3, p));
      return [u[0] + v[0], u[1] + v[1], u[2] + v[2]];
    });
    for (let i = 0; i < 12; i++) box.step(0.05, 0.002);
    for (const p of [[0.4, 1.1, 0.2], [0.9, -0.6, 0.8], [0.2, 0.3, -1.4]]) {
      const [a, b] = [box.velocity([p[0], p[1], p[2]]), box.velocity([-p[0], p[1], p[2]])];
      expect(Math.hypot(...a)).toBeGreaterThan(0.05);
      [-a[0], a[1], a[2]].forEach((v, k) => expect(b[k]).toBeCloseTo(v, 3));
    }
  }, 60_000);

  it('takes the squeezing out of a flow', () => {
    const box = new FluidBox(32, 4);
    box.add(([x, y, z]) => [Math.exp(-x * x - y * y - z * z), 0, 0]);
    expect(box.squeezedBefore).toBeGreaterThan(0.1);
    expect(box.squeezing()).toBeLessThan(0.25 * box.squeezedBefore);
  }, 30_000);
});
