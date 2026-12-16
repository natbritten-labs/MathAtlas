import { describe, expect, it } from 'vitest';
import type { Point } from '@/lib/group-theory/geometry';
import { motionBetween } from '@/lib/group-theory/rigid-motion';
import {
  applyMatrix, D4_ELEMENTS, d4Frame, S3_ELEMENTS, s3Frame, SQUARE_VERTICES, toScreen, TRIANGLE_VERTICES,
} from '@/lib/representation-theory/symmetry-actions';

const screen = (p: Point) => toScreen(p, 0, 0, 1);
const STEPS = Array.from({ length: 41 }, (_, i) => i / 40);

/** Total signed screen angle a point sweeps over the frames (y down: negative is anticlockwise). */
function screenSweep(frames: Point[]): number {
  let total = 0;
  for (let i = 1; i < frames.length; i++) {
    const a = screen(frames[i - 1]), b = screen(frames[i]);
    const d = Math.atan2(b.y, b.x) - Math.atan2(a.y, a.x);
    total += Math.atan2(Math.sin(d), Math.cos(d));
  }
  return total;
}

type Matrix = [number, number, number, number];
const det = (m: Matrix) => m[0] * m[3] - m[1] * m[2];

/** Rotation angle of a rotation matrix, in maths coordinates (anticlockwise positive). */
const matrixAngle = (m: Matrix) => Math.atan2(m[2], m[0]);

/** Mirror line of a reflection matrix, as an angle in maths coordinates. */
const matrixAxis = (m: Matrix) => Math.atan2(m[2], m[0]) / 2;

function checkElement(
  name: string,
  m: Matrix,
  base: Point[],
  frame: (t: number) => { vertices: Point[]; columns: Point[] },
  expectedSweep?: number,
) {
  const end = frame(1);
  // The matrix sends each vertex where the drawn shape ends up.
  base.forEach((v, i) => {
    const mv = applyMatrix(m, v);
    expect(end.vertices[i].x, name).toBeCloseTo(mv.x, 9);
    expect(end.vertices[i].y, name).toBeCloseTo(mv.y, 9);
  });
  expect(end.columns[0].x).toBeCloseTo(m[0], 9);
  expect(end.columns[0].y).toBeCloseTo(m[2], 9);
  expect(end.columns[1].x).toBeCloseTo(m[1], 9);
  expect(end.columns[1].y).toBeCloseTo(m[3], 9);

  const frames = STEPS.map(frame);
  if (det(m) > 0) {
    // On screen, every vertex and both arrows turn by the same angle: the matrix's own, mirrored by y-down.
    const want = expectedSweep ?? -matrixAngle(m);
    base.forEach((_, i) => expect(screenSweep(frames.map(f => f.vertices[i])), name).toBeCloseTo(want, 6));
    [0, 1].forEach(c => expect(screenSweep(frames.map(f => f.columns[c])), name).toBeCloseTo(want, 6));
  } else {
    // The shape and the arrows flip over the same mirror line, the matrix's.
    const sv = motionBetween(base.map(screen), end.vertices.map(screen));
    const sc = motionBetween([{ x: 1, y: 0 }, { x: 0, y: 1 }].map(screen), end.columns.map(screen));
    expect(sv.kind).toBe('reflection');
    expect(sc.kind).toBe('reflection');
    if (sv.kind === 'reflection' && sc.kind === 'reflection') {
      const screenAxis = -matrixAxis(m);
      expect(Math.sin(sv.axisAngle - screenAxis), name).toBeCloseTo(0, 9);
      expect(Math.sin(sc.axisAngle - screenAxis), name).toBeCloseTo(0, 9);
      // Mid-flip, every point keeps its component along that line.
      const u = { x: Math.cos(screenAxis), y: Math.sin(screenAxis) };
      for (const f of frames) {
        f.vertices.forEach((p, i) => {
          const a = screen(p), b = screen(base[i]);
          expect(a.x * u.x + a.y * u.y).toBeCloseTo(b.x * u.x + b.y * u.y, 9);
        });
      }
    }
  }
}

describe('S₃ on the triangle: shape, arrows and matrix agree', () => {
  it('each matrix permutes the vertices as its permutation says', () => {
    for (const el of S3_ELEMENTS) {
      TRIANGLE_VERTICES.forEach((v, i) => {
        const mv = applyMatrix(el.matrix2d, v);
        expect(mv.x, el.name).toBeCloseTo(TRIANGLE_VERTICES[el.permutation[i]].x, 9);
        expect(mv.y, el.name).toBeCloseTo(TRIANGLE_VERTICES[el.permutation[i]].y, 9);
      });
    }
  });

  for (const el of S3_ELEMENTS) {
    it(`${el.name}: the triangle and both arrows move as the matrix does`, () => {
      checkElement(el.name, el.matrix2d, TRIANGLE_VERTICES, t => s3Frame(el, t));
    });
  }

  it('(123) turns anticlockwise on screen by 120°, and (132) clockwise', () => {
    const rot = (name: string) => S3_ELEMENTS.find(e => e.name.startsWith(name))!;
    const sweep = (name: string) => screenSweep(STEPS.map(t => s3Frame(rot(name), t).vertices[0]));
    expect(sweep('(123)')).toBeCloseTo((-2 * Math.PI) / 3, 6);
    expect(sweep('(132)')).toBeCloseTo((2 * Math.PI) / 3, 6);
  });

  it('puts vertex 1 at the top and vertices 2 and 3 anticlockwise from it', () => {
    const [a, b, c] = TRIANGLE_VERTICES.map(screen);
    expect(a.y).toBeLessThan(0); // top of the canvas
    expect(b.x).toBeLessThan(0); // lower left
    expect(c.x).toBeGreaterThan(0); // lower right
  });
});

describe('D₄ on the square: shape and matrix agree', () => {
  D4_ELEMENTS.forEach((el, idx) => {
    // r^k sweeps k quarter-turns anticlockwise, so r³ is 270° as labelled.
    const sweep = el.type === 'rotation' ? (-idx * Math.PI) / 2 : undefined;
    it(`${el.name}: the square and the matrix columns move as the matrix does`, () => {
      checkElement(el.name, el.matrix, SQUARE_VERTICES, t => d4Frame(el, t), sweep);
    });
  });
});
