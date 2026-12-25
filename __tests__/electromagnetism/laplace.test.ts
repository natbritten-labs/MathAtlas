import { describe, expect, it } from 'vitest';
import { EPS0 } from '@/lib/electromagnetism/constants';
import { forceOn, potential } from '@/lib/electromagnetism/charges';
import { capacitancePerMetre, feed, gradient, hasHole, makeSheet, solve, vanDerPauw } from '@/lib/electromagnetism/laplace';
import { ballDensity, ballForce, ballImages, planeDensity, planeForce } from '@/lib/electromagnetism/images';

const nC = 1e-9;

describe('Laplace solver', () => {
  it('matches the capacitance of a coaxial cable', () => {
    const n = 161;
    const s = makeSheet(n, n);
    for (let k = 0; k < n * n; k++) {
      const r = Math.hypot((k % n) - 80, Math.floor(k / n) - 80);
      if (r < 20 || r > 70) s.held[k] = 1;
      if (r < 20) s.V[k] = 1;
    }
    expect(solve(s).converged).toBe(true);
    expect(Math.abs(capacitancePerMetre(s) / ((2 * Math.PI * EPS0) / Math.log(70 / 20)) - 1)).toBeLessThan(0.03);
  });
  it('is exact between wide plates, with a slab of glass', () => {
    const w = 20;
    const s = makeSheet(w, 41);
    for (let i = 0; i < w; i++) {
      s.held[i] = s.held[40 * w + i] = 1;
      s.V[i] = 1;
      for (let j = 21; j < 40; j++) s.k[j * w + i] = 5;
    }
    solve(s, 1e-10);
    // Faces in series: 20 of vacuum (held to first cell included), one between vacuum and glass, 19 of glass.
    const resistance = 20 + (1 + 1 / 5) / 2 + 19 / 5;
    expect(capacitancePerMetre(s) / EPS0).toBeCloseTo(w / resistance, 8);
    const { ey } = gradient(s);
    expect(ey[5 * w + 7] / ey[30 * w + 7]).toBeCloseTo(5, 5);
  });
  it('keeps the field out of a closed box', () => {
    const n = 60;
    const s = makeSheet(n, n);
    for (let i = 0; i < n; i++) {
      s.held[i * n] = s.held[i * n + n - 1] = 1;
      s.V[i * n] = 1;
    }
    for (let j = 20; j < 40; j++)
      for (let i = 20; i < 40; i++)
        if (i === 20 || i === 39 || j === 20 || j === 39) {
          s.held[j * n + i] = 1;
          s.V[j * n + i] = 0.5;
        }
    solve(s, 1e-9);
    const { ex, ey } = gradient(s);
    expect(Math.hypot(ex[30 * n + 30], ey[30 * n + 30])).toBeLessThan(1e-6);
    expect(Math.abs(ex[30 * n + 10])).toBeGreaterThan(0.005);
  });
  it('confirms van der Pauw’s theorem for a lopsided shape', () => {
    const n = 81;
    const metal = new Uint8Array(n * n);
    for (let k = 0; k < n * n; k++) {
      const x = ((k % n) - 40) / 40;
      const y = (Math.floor(k / n) - 40) / 40;
      metal[k] = Math.hypot(x, y) < 0.7 + 0.2 * Math.cos(3 * Math.atan2(y, x) + 1) ? 1 : 0;
    }
    const rim = (angle: number) => {
      let c = 0;
      for (let r = 0; r < 40; r += 0.25) {
        const k = Math.round(40 + r * Math.sin(angle)) * n + Math.round(40 + r * Math.cos(angle));
        if (metal[k]) c = k;
      }
      return c;
    };
    const [A, B, C2, D] = [0.2, 1.5, 3.4, 5].map(rim);
    const v1 = feed(n, n, metal, A, B) as Float64Array;
    const v2 = feed(n, n, metal, B, C2) as Float64Array;
    const rs = vanDerPauw(Math.abs(v1[D] - v1[C2]), Math.abs(v2[A] - v2[D]));
    expect(Math.abs(rs - 1)).toBeLessThan(0.05);
    expect(hasHole(n, n, metal)).toBe(false);
    metal[40 * n + 40] = 0;
    expect(hasHole(n, n, metal)).toBe(true);
    expect(vanDerPauw(1, 1)).toBeCloseTo(Math.PI / Math.LN2, 9);
  });
});

describe('image charges', () => {
  it('put exactly −q on a grounded plane and −qR/d on a grounded ball', () => {
    let s = 0;
    const d = 0.05;
    for (let i = 0; i < 100000; i++) {
      const r = (i + 0.5) * 2e-3 * d;
      s += planeDensity(nC, d, r) * 2 * Math.PI * r * 2e-3 * d;
    }
    expect(s / nC).toBeCloseTo(-1, 1);
    for (const grounded of [true, false]) {
      let b = 0;
      for (let i = 0; i < 4000; i++) {
        const t = ((i + 0.5) / 4000) * Math.PI;
        b += ballDensity(nC, 0.09, 0.03, t, grounded) * 2 * Math.PI * 0.03 ** 2 * Math.sin(t) * (Math.PI / 4000);
      }
      expect(b / nC).toBeCloseTo(grounded ? -1 / 3 : 0, 5);
    }
  });
  it('leave the ball at one potential and pull as the image does', () => {
    const q = { x: 0.09, y: 0.02, q: nC };
    for (const grounded of [true, false]) {
      const all = [q, ...ballImages(nC, q.x, q.y, 0.03, grounded)];
      const v = [0, 1, 2, 4].map((a) => potential(all, 0.03 * Math.cos(a), 0.03 * Math.sin(a)));
      v.forEach((x) => expect(x).toBeCloseTo(v[0], 6));
      if (grounded) expect(v[0]).toBeCloseTo(0, 6);
      expect(Math.hypot(...forceOn(all, 0)) / ballForce(nC, Math.hypot(q.x, q.y), 0.03, grounded)).toBeCloseTo(1, 9);
    }
    // Close to a big ball it is as good as a plane.
    expect(ballForce(nC, 1.001, 1, true) / planeForce(nC, 0.001)).toBeCloseTo(1, 1);
  });
});
