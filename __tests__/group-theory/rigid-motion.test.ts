import { describe, expect, it } from 'vitest';
import { compose, identity } from '@/lib/galois/groups';
import {
  applyPermutationToPoints, applyReflection, applyRotation, regularPolygonVertices, R_SCREEN_TURN, type Point,
} from '@/lib/group-theory/geometry';
import { interpolateSymmetry, motionBetween, type RigidMotion } from '@/lib/group-theory/rigid-motion';

const R = 90;
const NS = [3, 4, 5, 6];
const SAMPLES = [0.1, 0.25, 0.5, 0.75, 0.9];
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const radius = (p: Point) => Math.hypot(p.x, p.y);
const edges = (ps: Point[]) => ps.map((p, i) => dist(p, ps[(i + 1) % ps.length]));

/**
 * Every element of Dₙ built from r and s by permutation products, never from
 * labels: rotations rᵏ and reflections s∘rᵏ.
 */
function dihedral(n: number) {
  const r = applyRotation(n, 1);
  const s = applyReflection(n);
  const rotations = Array.from({ length: n }, (_, k) => applyRotation(n, k));
  const reflections = rotations.map(rk => compose(s, rk));
  return { r, s, rotations, reflections, all: [...rotations, ...reflections] };
}

/** The whole isometry `motion`, applied to a point. */
function applyMotion(p: Point, m: RigidMotion): Point {
  if (m.kind === 'rotation') {
    const c = Math.cos(m.angle), sn = Math.sin(m.angle);
    return { x: p.x * c - p.y * sn, y: p.x * sn + p.y * c };
  }
  const c = Math.cos(2 * m.axisAngle), sn = Math.sin(2 * m.axisAngle);
  return { x: p.x * c + p.y * sn, y: p.x * sn - p.y * c };
}

function expectPointsClose(a: Point[], b: Point[]) {
  expect(a).toHaveLength(b.length);
  a.forEach((p, i) => {
    expect(p.x).toBeCloseTo(b[i].x, 9);
    expect(p.y).toBeCloseTo(b[i].y, 9);
  });
}

function expectSameMotion(a: RigidMotion, b: RigidMotion) {
  expect(a.kind).toBe(b.kind);
  if (a.kind === 'rotation' && b.kind === 'rotation') expect(a.angle).toBeCloseTo(b.angle, 9);
  if (a.kind === 'reflection' && b.kind === 'reflection') {
    // Mirror lines are the same if the axis angles agree modulo π.
    expect(Math.sin(a.axisAngle - b.axisAngle)).toBeCloseTo(0, 9);
  }
}

/** Screen angle of a point (SVG, y down): anticlockwise on screen is negative. */
const screenAngle = (p: Point) => Math.atan2(p.y, p.x);

describe('drawing convention', () => {
  it('puts vertex 0 at the top and runs positions anticlockwise on screen', () => {
    for (const n of NS) {
      const base = regularPolygonVertices(n, R);
      expect(base[0].x).toBeCloseTo(0, 9);
      expect(base[0].y).toBeCloseTo(-R, 9);
      // Position 1 is anticlockwise from position 0: to its left, at a smaller screen angle.
      expect(base[1].x).toBeLessThan(0);
      for (let i = 0; i < n; i++) {
        expect(screenAngle(base[i])).toBeCloseTo(Math.atan2(Math.sin(-Math.PI / 2 - (2 * Math.PI * i) / n), Math.cos(-Math.PI / 2 - (2 * Math.PI * i) / n)), 9);
      }
    }
  });

  it('draws label j at position P(j)', () => {
    for (const n of NS) {
      const base = regularPolygonVertices(n, R);
      for (const P of dihedral(n).all) {
        const drawn = applyPermutationToPoints(base, P);
        P.forEach((pos, j) => expect(drawn[j]).toEqual(base[pos]));
      }
    }
  });

  it('s is the flip across the vertical axis through vertex 0', () => {
    for (const n of NS) {
      const base = regularPolygonVertices(n, R);
      const m = motionBetween(base, applyPermutationToPoints(base, dihedral(n).s));
      expect(m.kind).toBe('reflection');
      if (m.kind === 'reflection') expect(Math.cos(m.axisAngle)).toBeCloseTo(0, 9);
    }
  });
});

describe('interpolateSymmetry for rotations', () => {
  for (const n of NS) {
    const base = regularPolygonVertices(n, R);
    dihedral(n).rotations.slice(1).forEach((rk, idx) => {
      const k = idx + 1;
      it(`keeps the ${n}-gon rigid through r^${k} and sweeps ${k}·360/${n}° anticlockwise`, () => {
        const to = applyPermutationToPoints(base, rk);
        for (const t of SAMPLES) {
          const pts = interpolateSymmetry(base, to, t, { turn: R_SCREEN_TURN });
          pts.forEach(p => expect(radius(p)).toBeCloseTo(R, 9));
          edges(pts).forEach((e, i) => expect(e).toBeCloseTo(edges(base)[i], 9));
        }
        const m = motionBetween(base, to, R_SCREEN_TURN);
        expect(m.kind).toBe('rotation');
        if (m.kind === 'rotation') expect(m.angle).toBeCloseTo((-2 * Math.PI * k) / n, 9);
      });
    });
  }

  it('does not collapse a square through a half-turn', () => {
    const base = regularPolygonVertices(4, R);
    const to = applyPermutationToPoints(base, applyRotation(4, 2));
    interpolateSymmetry(base, to, 0.5, { turn: R_SCREEN_TURN }).forEach(p => expect(radius(p)).toBeCloseTo(R, 9));
  });

  it('takes the shorter way round when no direction is given', () => {
    const base = regularPolygonVertices(4, R);
    const m = motionBetween(base, applyPermutationToPoints(base, applyRotation(4, 3)));
    expect(m.kind === 'rotation' && m.angle).toBeCloseTo(Math.PI / 2, 9);
  });

  it('leaves the identity still', () => {
    const base = regularPolygonVertices(5, R);
    expectPointsClose(interpolateSymmetry(base, base, 0.5, { turn: R_SCREEN_TURN }), base);
  });
});

describe('interpolateSymmetry for reflections', () => {
  for (const n of NS) {
    const base = regularPolygonVertices(n, R);
    dihedral(n).reflections.forEach((ref, k) => {
      it(`flips the ${n}-gon over a fixed mirror line for s∘r^${k}`, () => {
        const to = applyPermutationToPoints(base, ref);
        const motion = motionBetween(base, to);
        expect(motion.kind).toBe('reflection');
        if (motion.kind !== 'reflection') return;
        const u = { x: Math.cos(motion.axisAngle), y: Math.sin(motion.axisAngle) };
        for (const t of SAMPLES) {
          interpolateSymmetry(base, to, t).forEach((p, i) => {
            expect(p.x * u.x + p.y * u.y).toBeCloseTo(base[i].x * u.x + base[i].y * u.y, 9);
          });
        }
      });
    });
  }
});

describe('interpolateSymmetry endpoints', () => {
  it('returns exactly the start and end positions', () => {
    for (const n of NS) {
      const base = regularPolygonVertices(n, R);
      for (const P of dihedral(n).all) {
        const to = applyPermutationToPoints(base, P);
        expect(interpolateSymmetry(base, to, 0)).toEqual(base);
        expect(interpolateSymmetry(base, to, 1, { turn: R_SCREEN_TURN })).toEqual(to);
      }
    }
  });
});

/** Each symmetry's fixed motion of the plane, read off from its picture. */
const fixedMotion = (base: Point[], P: number[]) =>
  motionBetween(base, applyPermutationToPoints(base, P), R_SCREEN_TURN);

describe('Composing Symmetries: A * B = A∘B, B first then A', () => {
  for (const n of NS) {
    it(`animates both steps as fixed motions for every pair in D${n}`, () => {
      const base = regularPolygonVertices(n, R);
      const { all } = dihedral(n);
      for (const A of all) {
        for (const B of all) {
          // As the component computes it.
          const composed = B.map((_, i) => A[B[i]]);
          expect(composed).toEqual(compose(A, B));
          const afterB = applyPermutationToPoints(base, B);
          const afterAB = applyPermutationToPoints(base, composed);

          // Step 1 ends at B's fixed motion applied to the start.
          expectPointsClose(afterB, base.map(p => applyMotion(p, fixedMotion(base, B))));

          // Step 2 is exactly A's fixed motion, applied to the B picture.
          const motionA = fixedMotion(base, A);
          expectSameMotion(motionBetween(afterB, afterAB, R_SCREEN_TURN), motionA);
          expectPointsClose(afterB.map(p => applyMotion(p, motionA)), afterAB);

          // And each rotation step stays rigid in transit (a flip foreshortens by design).
          for (const [from, to] of [[base, afterB], [afterB, afterAB]]) {
            if (motionBetween(from, to).kind !== 'rotation') continue;
            const pts = interpolateSymmetry(from, to, 0.5, { turn: R_SCREEN_TURN });
            pts.forEach(p => expect(radius(p)).toBeCloseTo(R, 9));
          }
        }
      }
    });

    it(`r sweeps 360/${n}° anticlockwise in step 2, after a reflection too (D${n})`, () => {
      const base = regularPolygonVertices(n, R);
      const { r, all } = dihedral(n);
      for (const B of all) {
        const m = motionBetween(applyPermutationToPoints(base, B), applyPermutationToPoints(base, compose(r, B)), R_SCREEN_TURN);
        expect(m.kind === 'rotation' && m.angle).toBeCloseTo((-2 * Math.PI) / n, 9);
      }
    });

    it(`r * s and s * r differ, and both end at the right picture (D${n})`, () => {
      const base = regularPolygonVertices(n, R);
      const { r, s } = dihedral(n);
      expect(compose(r, s)).not.toEqual(compose(s, r));
      // r * s: flip first, then r turns anticlockwise.
      const afterS = applyPermutationToPoints(base, s);
      const rs = applyPermutationToPoints(base, compose(r, s));
      expectSameMotion(motionBetween(afterS, rs, R_SCREEN_TURN), { kind: 'rotation', angle: (-2 * Math.PI) / n });
      // s * r: turn first, then flip across the vertical axis.
      const afterR = applyPermutationToPoints(base, r);
      const sr = applyPermutationToPoints(base, compose(s, r));
      expectSameMotion(motionBetween(afterR, sr), fixedMotion(base, s));
    });
  }
});

describe('Symmetry Explorer: each click applies the symmetry as a fixed motion', () => {
  for (const n of NS) {
    it(`clicking A then B ends at B∘A, with each step the clicked motion (D${n})`, () => {
      const base = regularPolygonVertices(n, R);
      const { all } = dihedral(n);
      for (const A of all) {
        for (const B of all) {
          // The component's update: newPerm = compose(sym, current).
          let current = identity(n);
          let shown = applyPermutationToPoints(base, current);
          for (const sym of [A, B]) {
            const next = compose(sym, current);
            const target = applyPermutationToPoints(base, next);
            expectSameMotion(motionBetween(shown, target, R_SCREEN_TURN), fixedMotion(base, sym));
            current = next;
            shown = target;
          }
          expect(current).toEqual(compose(B, A));
          expect(shown).toEqual(applyPermutationToPoints(base, compose(B, A)));
        }
      }
    });
  }
});
