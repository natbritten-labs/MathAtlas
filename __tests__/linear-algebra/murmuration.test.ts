import { describe, expect, it } from 'vitest';
import { seededRng } from '@/lib/crypto/random';
import { powerIteration, svd } from '@/lib/linear-algebra/decompositions';
import { approxEqual, cross, det, dot, identity, inverse, matMul, matVec, norm, transpose, vApproxEqual, vScale, vSub, type Matrix, type Vec } from '@/lib/linear-algebra/dense';
import { rotationAxis, scaling3, shear3 } from '@/lib/linear-algebra/maps';
import { axisAngle, between, keptLines, partOf, polar, pressFlat, pull, reach, stretchAlong, within } from '@/lib/linear-algebra/murmuration';

const rng = seededRng(2026);
const some = (s = 1) => (rng() - 0.5) * 2 * s;
const vec = (s = 1): Vec => [some(s), some(s), some(s)];
const unit = (): Vec => { for (;;) { const v = vec(); const l = norm(v); if (l < 1 && l > 0.1) return vScale(v, 1 / l); } };
const matrix = (s = 1.5): Matrix => [vec(s), vec(s), vec(s)];
const on = (m: Matrix, v: Vec) => matVec(m, v) as Vec;
const times = (a: Matrix, b: Matrix) => matMul(a, b) as Matrix;

const LINES: Vec[] = [[0.96, 0.26, 0.1], [-0.35, 0.9, 0.25], [0.1, -0.3, 0.95]];
const A = stretchAlong(LINES, [1.45, 0.9, 0.6]);

describe('a flock that obeys a matrix', () => {
  it('keeps straight lines straight, in proportion, and the middle fixed, at every moment', () => {
    for (let k = 0; k < 40; k++) {
      const [from, to] = [matrix(), matrix()];
      for (const t of [0, 0.2, 0.5, 0.83, 1]) {
        for (const m of [between(from, to, t), partOf(to, t)]) {
          expect(norm(on(m, [0, 0, 0]))).toBe(0);
          const [p, q, s] = [vec(), vec(), rng()];
          const bird = p.map((x, i) => x + s * (q[i] - x));
          const [P, Q, B] = [on(m, p), on(m, q), on(m, bird)];
          expect(vApproxEqual(B, P.map((x, i) => x + s * (Q[i] - x)), 1e-9)).toBe(true);
        }
      }
    }
  });

  it('starts and ends where it should, without a jump on the way', () => {
    for (let k = 0; k < 30; k++) {
      const [from, to] = [matrix(), matrix()];
      expect(approxEqual(between(from, to, 1e-7), from, 1e-5)).toBe(true);
      expect(approxEqual(between(from, to, 1 - 1e-7), to, 1e-5)).toBe(true);
      expect(approxEqual(partOf(to, 0), identity(3), 1e-12)).toBe(true);
      expect(approxEqual(partOf(to, 1), to, 1e-12)).toBe(true);
    }
  });

  it('turns a rotation into a rotation through rotations', () => {
    const turn = rotationAxis([1, 2, -0.5], 2.4)!;
    for (const t of [0.1, 0.4, 0.7]) {
      const m = partOf(turn, t);
      expect(approxEqual(times(m, transpose(m)), identity(3), 1e-10)).toBe(true);
      expect(approxEqual(m, rotationAxis([1, 2, -0.5], 2.4 * t)!, 1e-9)).toBe(true);
    }
  });

  it('splits a matrix into a rotation and a symmetric stretch', () => {
    for (let k = 0; k < 40; k++) {
      const m = matrix();
      const { turn, stretch } = polar(m);
      expect(approxEqual(times(turn, stretch), m, 1e-9)).toBe(true);
      expect(approxEqual(times(turn, transpose(turn)), identity(3), 1e-9)).toBe(true);
      expect(det(turn)).toBeCloseTo(1, 9);
      expect(approxEqual(stretch, transpose(stretch), 1e-9)).toBe(true);
    }
  });

  it('finds the axis and angle of a rotation, also at half a turn', () => {
    for (const angle of [0.001, 1, 3, Math.PI - 1e-6, Math.PI]) {
      const axis = unit();
      const found = axisAngle(rotationAxis(axis, angle)!);
      expect(found.angle).toBeCloseTo(angle, 6);
      expect(Math.abs(dot(found.axis, axis))).toBeCloseTo(1, 8);
      expect(approxEqual(rotationAxis(found.axis, found.angle)!, rotationAxis(axis, angle)!, 1e-6)).toBe(true);
    }
  });
});

describe('the shape of the flock', () => {
  /** Largest and smallest |Mv| over the unit sphere, by climbing from many starts: no decomposition used */
  const extreme = (m: Matrix, sign: number) => {
    let best = -Infinity;
    for (let k = 0; k < 24; k++) {
      let v = unit();
      let step = 0.5;
      let here = sign * norm(on(m, v));
      while (step > 1e-7) {
        const w = v.map((x) => x + some(step));
        const next = vScale(w, 1 / norm(w));
        const there = sign * norm(on(m, next));
        if (there > here) { v = next; here = there; } else step *= 0.96;
      }
      best = Math.max(best, here);
    }
    return sign * best;
  };

  it('is an ellipsoid whose half-axes are the singular values', () => {
    for (const m of [A, times(A, A), matrix(), matrix()]) {
      const { U, S } = svd(m);
      expect(extreme(m, 1)).toBeCloseTo(S[0], 5);
      expect(extreme(m, -1)).toBeCloseTo(S[2], 5);
      expect(S[0] * S[1] * S[2]).toBeCloseTo(Math.abs(det(m)), 9);
      const back = inverse(m)!;
      const form = times(transpose(back), back);
      for (let k = 0; k < 50; k++) {
        const w = on(m, unit());
        expect(dot(w, on(form, w))).toBeCloseTo(1, 8);
        const along = on(transpose(U), w);
        expect(along.reduce((s, x, i) => s + (x / S[i]) ** 2, 0)).toBeCloseTo(1, 8);
      }
      expect(reach(m).length).toBeCloseTo(S[0], 9);
      let top = 0;
      for (let k = 0; k < 20000; k++) top = Math.max(top, on(m, unit())[1]);
      expect(reach(m).height).toBeGreaterThanOrEqual(top);
      expect(reach(m).height).toBeCloseTo(top, 1);
    }
  });

  it('has a volume that is multiplied by the determinant, counted with random points', () => {
    for (const m of [A, stretchAlong(LINES, [1.6, -0.9, 0.5]), pull(A, [0, 1, 0], [0.5, 0.7, 0.4])]) {
      const back = inverse(m)!;
      const box = m.map((row) => norm(row));
      let hits = 0;
      const n = 200000;
      for (let k = 0; k < n; k++) if (norm(on(back, box.map((b) => some(b)))) < 1) hits++;
      const volume = (hits / n) * 8 * box[0] * box[1] * box[2];
      expect(volume / ((4 / 3) * Math.PI) / Math.abs(det(m))).toBeCloseTo(1, 1);
    }
  });
});

describe('the golden lines', () => {
  it('are the directions put in, and Av = λv, all the way along', () => {
    const { lines } = keptLines(A);
    expect(lines.map((l) => +l.factor.toFixed(9))).toEqual([1.45, 0.9, 0.6]);
    lines.forEach(({ direction }, i) => {
      expect(Math.abs(dot(direction, LINES[i])) / norm(LINES[i])).toBeCloseTo(1, 9);
      for (const t of [0.25, 0.5, 0.75, 1]) expect(norm(cross(on(partOf(A, t), direction), direction))).toBeLessThan(1e-9);
    });
  });

  it('hold their birds at every moment while any matrix acts', () => {
    for (let k = 0; k < 200; k++) {
      const m = k % 4 ? matrix(2) : rotationAxis(unit(), 0.2 + 2.7 * rng())!;
      for (const { direction } of keptLines(m).lines) {
        for (const t of [0.2, 0.5, 0.8]) expect(norm(cross(on(partOf(m, t), direction), direction))).toBeLessThan(1e-6);
      }
    }
  });

  it('are not the axes of the ellipsoid, unless the matrix is symmetric', () => {
    const furthest = (m: Matrix) => transpose(svd(m).U)[0];
    expect(Math.abs(dot(keptLines(A).lines[0].direction, furthest(A)))).toBeLessThan(0.9999);
    const even = times(transpose(A), A);
    expect(Math.abs(dot(keptLines(even).lines[0].direction, furthest(even)))).toBeCloseTo(1, 8);
  });

  it('always number at least one in three dimensions, and satisfy the equation', () => {
    for (let k = 0; k < 600; k++) {
      const m = matrix(2);
      const { lines, plane, all } = keptLines(m);
      expect(all).toBe(false);
      expect(plane).toBeNull();
      expect([1, 3]).toContain(lines.length);
      for (const { direction, factor } of lines) {
        expect(norm(vSub(on(m, direction), vScale(direction, factor)))).toBeLessThan(1e-6);
        expect(det(m.map((row, i) => row.map((x, j) => x - (i === j ? factor : 0))))).toBeCloseTo(0, 6);
      }
    }
  });

  it('for a rotation are only the axis', () => {
    const axis = unit();
    const { lines, plane } = keptLines(rotationAxis(axis, 2.2)!);
    expect(plane).toBeNull();
    expect(lines).toHaveLength(1);
    expect(lines[0].factor).toBeCloseTo(1, 9);
    expect(Math.abs(dot(lines[0].direction, axis))).toBeCloseTo(1, 9);
  });

  it('for a shear fill one plane, and no line outside it is kept', () => {
    const m = shear3(1.1);
    const { lines, plane, all } = keptLines(m);
    expect(all).toBe(false);
    expect(lines).toHaveLength(0);
    expect(plane!.factor).toBeCloseTo(1, 12);
    expect(Math.abs(cross(plane!.across[0], plane!.across[1])[2])).toBeCloseTo(1, 9);
    for (let k = 0; k < 100; k++) {
      const v = unit();
      if (Math.abs(v[2]) > 0.05) expect(norm(cross(on(m, v), v))).toBeGreaterThan(1e-3);
      else expect(norm(vSub(on(m, [v[0], v[1], 0]), [v[0], v[1], 0]))).toBe(0);
    }
  });

  it('are all of them when the ball only grows', () => {
    expect(keptLines(scaling3(1.3, 1.3, 1.3)).all).toBe(true);
    expect(keptLines(identity(3)).all).toBe(true);
  });

  it('draw the flock towards the strongest, by the ratio of the two largest eigenvalues each time', () => {
    const target = LINES[0].map((x) => x / norm(LINES[0]));
    const steps = powerIteration(A, [0.3, 0.8, 0.4], 40).map((s) => norm(cross(s.vector, target)));
    for (const k of [20, 25, 30]) expect(steps[k + 1] / steps[k]).toBeCloseTo(0.9 / 1.45, 2);
  });
});

describe('pulling one bird', () => {
  it('sends that bird there and leaves the birds at right angles to it alone', () => {
    for (let k = 0; k < 50; k++) {
      const [m, v, to] = [matrix(), unit(), vec(2)];
      const next = pull(m, v, to);
      expect(vApproxEqual(on(next, v), to, 1e-9)).toBe(true);
      const side = cross(v, vec());
      expect(vApproxEqual(on(next, side), on(m, side), 1e-9)).toBe(true);
    }
  });

  it('stays inside its limits', () => {
    for (let k = 0; k < 50; k++) {
      const m = within(A, pull(A, unit(), vec(6)), 1.0, 2.6);
      const { height, length } = reach(m);
      expect(height).toBeLessThanOrEqual(1.0 + 1e-9);
      expect(length).toBeLessThanOrEqual(2.6 + 1e-9);
    }
  });

  it('makes a thin flock flat, with determinant zero, and leaves others as they are', () => {
    const thin = pull(identity(3), [0, 0, 1], [0.4, 0.2, 0.03]);
    const flat = pressFlat(thin, 0.07);
    expect(det(flat)).toBeCloseTo(0, 12);
    expect(approxEqual(flat, thin, 0.05)).toBe(true);
    expect(pressFlat(A, 0.07)).toBe(A);
  });
});
