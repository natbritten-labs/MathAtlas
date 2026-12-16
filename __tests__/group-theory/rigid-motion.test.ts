import { describe, expect, it } from 'vitest';
import { getAllSymmetries, regularPolygonVertices, type Point } from '@/lib/group-theory/geometry';
import { dihedralTurn, interpolateSymmetry, motionBetween } from '@/lib/group-theory/rigid-motion';

const R = 90;
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const radius = (p: Point) => Math.hypot(p.x, p.y);
const edges = (ps: Point[]) => ps.map((p, i) => dist(p, ps[(i + 1) % ps.length]));

/** Where each labelled vertex sits after a symmetry, as the Group Theory demos place them. */
function place(base: Point[], perm: number[]): Point[] {
  const out = new Array<Point>(base.length);
  perm.forEach((label, position) => { out[label] = base[position]; });
  return out;
}

const SAMPLES = [0.1, 0.25, 0.5, 0.75, 0.9];

describe('interpolateSymmetry for rotations', () => {
  for (const n of [3, 4, 5, 6]) {
    const base = regularPolygonVertices(n, R);
    const rotations = getAllSymmetries(n, R).slice(1, n);
    for (const sym of rotations) {
      it(`keeps the ${n}-gon rigid through ${sym.label}`, () => {
        const to = place(base, sym.permutation);
        const turn = dihedralTurn(base);
        for (const t of SAMPLES) {
          const pts = interpolateSymmetry(base, to, t, { turn });
          pts.forEach(p => expect(radius(p)).toBeCloseTo(R, 9));
          edges(pts).forEach((e, i) => expect(e).toBeCloseTo(edges(base)[i], 9));
        }
      });
    }
  }

  it('does not collapse a square through a half-turn', () => {
    const base = regularPolygonVertices(4, R);
    const to = place(base, getAllSymmetries(4, R)[2].permutation); // r²
    const mid = interpolateSymmetry(base, to, 0.5, { turn: dihedralTurn(base) });
    mid.forEach(p => expect(radius(p)).toBeCloseTo(R, 9));
    const motion = motionBetween(base, to, dihedralTurn(base));
    expect(motion.kind).toBe('rotation');
    if (motion.kind === 'rotation') expect(Math.abs(motion.angle)).toBeCloseTo(Math.PI, 9);
  });

  it('turns rᵏ by k steps in the same direction as r', () => {
    const n = 4;
    const base = regularPolygonVertices(n, R);
    const syms = getAllSymmetries(n, R);
    const turn = dihedralTurn(base);
    const angles = [1, 2, 3].map(k => {
      const m = motionBetween(base, place(base, syms[k].permutation), turn);
      return m.kind === 'rotation' ? m.angle : NaN;
    });
    const step = angles[0];
    expect(Math.abs(step)).toBeCloseTo(Math.PI / 2, 9);
    expect(angles[1]).toBeCloseTo(2 * step, 9);
    expect(angles[2]).toBeCloseTo(3 * step, 9);
  });

  it('takes the shorter way round when no direction is given', () => {
    const base = regularPolygonVertices(4, R);
    const to = place(base, getAllSymmetries(4, R)[3].permutation); // r³
    const m = motionBetween(base, to);
    expect(m.kind === 'rotation' && Math.abs(m.angle)).toBeCloseTo(Math.PI / 2, 9);
  });

  it('leaves the identity still', () => {
    const base = regularPolygonVertices(5, R);
    const mid = interpolateSymmetry(base, base, 0.5, { turn: 1 });
    mid.forEach((p, i) => {
      expect(p.x).toBeCloseTo(base[i].x, 9);
      expect(p.y).toBeCloseTo(base[i].y, 9);
    });
  });
});

describe('interpolateSymmetry for reflections', () => {
  for (const n of [3, 4, 5, 6]) {
    const base = regularPolygonVertices(n, R);
    const reflections = getAllSymmetries(n, R).slice(n);
    for (const sym of reflections) {
      it(`flips the ${n}-gon over a fixed mirror line for ${sym.label}`, () => {
        const to = place(base, sym.permutation);
        const motion = motionBetween(base, to);
        expect(motion.kind).toBe('reflection');
        if (motion.kind !== 'reflection') return;
        const u = { x: Math.cos(motion.axisAngle), y: Math.sin(motion.axisAngle) };
        for (const t of SAMPLES) {
          const pts = interpolateSymmetry(base, to, t);
          pts.forEach((p, i) => {
            // The component along the mirror never changes.
            expect(p.x * u.x + p.y * u.y).toBeCloseTo(base[i].x * u.x + base[i].y * u.y, 9);
          });
        }
      });
    }
  }
});

describe('interpolateSymmetry endpoints', () => {
  it('returns exactly the start and end positions', () => {
    for (const n of [3, 4, 5, 6]) {
      const base = regularPolygonVertices(n, R);
      for (const sym of getAllSymmetries(n, R)) {
        const to = place(base, sym.permutation);
        expect(interpolateSymmetry(base, to, 0)).toEqual(base);
        expect(interpolateSymmetry(base, to, 1, { turn: dihedralTurn(base) })).toEqual(to);
      }
    }
  });
});

describe('composing step by step', () => {
  it('animates each step of r · r² on the square as a rigid motion', () => {
    const n = 4;
    const base = regularPolygonVertices(n, R);
    const syms = getAllSymmetries(n, R);
    const permA = syms[1].permutation; // r, applied second
    const permB = syms[2].permutation; // r², applied first
    const afterB = place(base, permB);
    const afterAB = place(base, permB.map((_, i) => permA[permB[i]]));
    for (const [from, to] of [[base, afterB], [afterB, afterAB]]) {
      for (const t of SAMPLES) {
        const pts = interpolateSymmetry(from, to, t, { turn: dihedralTurn(from) });
        pts.forEach(p => expect(radius(p)).toBeCloseTo(R, 9));
        edges(pts).forEach(e => expect(e).toBeCloseTo(edges(base)[0], 9));
      }
    }
  });

  it('turns r the same way relative to the labels after a reflection', () => {
    const n = 4;
    const base = regularPolygonVertices(n, R);
    const syms = getAllSymmetries(n, R);
    const s = syms[n].permutation;
    const r = syms[1].permutation;
    const afterS = place(base, s);
    const afterRS = place(base, s.map((_, i) => r[s[i]]));
    const m = motionBetween(afterS, afterRS, dihedralTurn(afterS));
    expect(m.kind).toBe('rotation');
    // A quarter-turn, not three-quarters the other way.
    expect(m.kind === 'rotation' && Math.abs(m.angle)).toBeCloseTo(Math.PI / 2, 9);
  });
});
