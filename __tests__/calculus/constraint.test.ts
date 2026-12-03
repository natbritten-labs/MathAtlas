import { describe, expect, it } from 'vitest';
import {
  chainSegments,
  constraintPath,
  extremaAlong,
  lagrangeAt,
  pointAt,
  projectOnto,
  type Segment,
} from '@/lib/calculus/constraint';

/** a circle of radius r as a shuffled soup of segments, with some reversed */
function circleSoup(r: number, n: number): Segment[] {
  const pts = Array.from({ length: n }, (_, i) => [r * Math.cos((2 * Math.PI * i) / n), r * Math.sin((2 * Math.PI * i) / n)]);
  const segs: Segment[] = pts.map((p, i) => {
    const q = pts[(i + 1) % n];
    return i % 3 === 0 ? [q[0], q[1], p[0], p[1]] : [p[0], p[1], q[0], q[1]];
  });
  // deterministic shuffle
  for (let i = segs.length - 1; i > 0; i--) {
    const j = (i * 7919) % (i + 1);
    [segs[i], segs[j]] = [segs[j], segs[i]];
  }
  return segs;
}

describe('chaining marching-squares segments', () => {
  it('rebuilds a closed circle of the right length', () => {
    const lines = chainSegments(circleSoup(1, 400), 1e-9);
    expect(lines).toHaveLength(1);
    expect(lines[0].closed).toBe(true);
    expect(lines[0].points).toHaveLength(400);
    const path = constraintPath(lines[0]);
    expect(path.length).toBeCloseTo(2 * Math.PI, 3);
  });

  it('keeps separate pieces apart and open curves open', () => {
    const segs: Segment[] = [...circleSoup(1, 50), [3, 0, 4, 0], [4, 0, 5, 1]];
    const lines = chainSegments(segs, 1e-9);
    expect(lines).toHaveLength(2);
    const open = lines.find((l) => !l.closed)!;
    expect(open.points).toHaveLength(3);
    const path = constraintPath(open);
    expect(path.length).toBeCloseTo(1 + Math.SQRT2, 12);
    expect(pointAt(path, 0.5)).toEqual([3.5, 0]);
    expect(pointAt(path, 99)).toEqual([5, 1]);
  });
});

describe('Lagrange multipliers', () => {
  const g = (x: number, y: number) => x * x + y * y;
  const gx = (x: number) => 2 * x;
  const gy = (_x: number, y: number) => 2 * y;
  const project = (x: number, y: number) => projectOnto(g, gx, gy, 1, x, y);
  const circle = constraintPath(chainSegments(circleSoup(1, 300), 1e-9)[0]);

  it('xy on the unit circle: maxima ½ and minima −½ at 45°, with λ = ±½', () => {
    const f = (x: number, y: number) => x * y;
    const ex = extremaAlong(f, circle, project);
    expect(ex).toHaveLength(4);
    for (const e of ex) {
      expect(Math.abs(e.x)).toBeCloseTo(Math.SQRT1_2, 6);
      expect(Math.abs(e.y)).toBeCloseTo(Math.SQRT1_2, 6);
      expect(e.value).toBeCloseTo(e.kind === 'max' ? 0.5 : -0.5, 10);
      const { lambda, angle } = lagrangeAt(e.y, e.x, gx(e.x), gy(e.x, e.y));
      expect(lambda).toBeCloseTo(e.value, 6); // λ = f here, since ∇(xy)·(x, y) = 2xy
      expect(angle).toBeLessThan(1e-5);
    }
  });

  it('x + y on the ellipse x²/4 + y² = 1 peaks at √5', () => {
    const G = (x: number, y: number) => (x * x) / 4 + y * y;
    const Gx = (x: number) => x / 2;
    const Gy = (_x: number, y: number) => 2 * y;
    const segs: Segment[] = circleSoup(1, 400).map(([a, b, c, d]) => [2 * a, b, 2 * c, d]);
    const path = constraintPath(chainSegments(segs, 1e-9)[0]);
    const ex = extremaAlong((x, y) => x + y, path, (x, y) => projectOnto(G, Gx, Gy, 1, x, y));
    const max = ex.find((e) => e.kind === 'max')!;
    expect(max.value).toBeCloseTo(Math.sqrt(5), 9);
    expect(max.x).toBeCloseTo(4 / Math.sqrt(5), 6);
    expect(lagrangeAt(1, 1, Gx(max.x), Gy(max.x, max.y)).lambda).toBeCloseTo(Math.sqrt(5) / 2, 6);
  });

  it('the fence: xy with 2x + y = 8 is largest at x = 2, y = 4 with λ = 2', () => {
    const path = constraintPath({ points: [[0, 8], [4, 0]], closed: false });
    const ex = extremaAlong((x, y) => x * y, path);
    expect(ex).toHaveLength(1);
    expect(ex[0].x).toBeCloseTo(2, 6);
    expect(ex[0].value).toBeCloseTo(8, 10);
    expect(lagrangeAt(ex[0].y, ex[0].x, 2, 1).lambda).toBeCloseTo(2, 6);
  });
});
