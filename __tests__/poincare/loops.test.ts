import { describe, expect, it, vi } from 'vitest';
import {
  bandLength,
  fromBall,
  greatCircle,
  toBalls,
  bandStep,
  embed,
  flowStatus,
  loopFromPoints,
  loopLength,
  prepareBand,
  projectToSurface,
  resampleLoop,
  shortenStep,
  torusLowerBound,
  windingAround,
  windingNumbers,
  type Hole,
  type Outer,
  type SurfaceLoop,
  type SurfaceSpec,
} from '@/lib/poincare/loops';

vi.setConfig({ testTimeout: 30_000 });

const TAU = 2 * Math.PI;
const SPHERE: SurfaceSpec = { kind: 'sphere', radius: 1 };
const TORUS: SurfaceSpec = { kind: 'torus', R: 2, r: 0.8 };
const SPACING = 0.08;

/** A loop of n points from a parametric curve s ∈ [0, 1). */
function curve(surface: SurfaceSpec, f: (s: number) => number[], n = 80): SurfaceLoop {
  const loop = loopFromPoints(surface, Array.from({ length: n }, (_, i) => f(i / n)), SPACING);
  if (!loop) throw new Error('no loop');
  return loop;
}

/** A circle of angular radius a about the north pole, tilted a little. */
const capCircle = (a: number, tilt = 0.3) => (s: number) => {
  const t = TAU * s;
  const p = [Math.sin(a) * Math.cos(t), Math.sin(a) * Math.sin(t), Math.cos(a)];
  // Rotate about the x-axis by `tilt`.
  return [p[0], p[1] * Math.cos(tilt) - p[2] * Math.sin(tilt), p[1] * Math.sin(tilt) + p[2] * Math.cos(tilt)];
};

/** Run the flow; returns the length history and the final loop. */
function run(loop: SurfaceLoop, steps: number, epsilon = 1e-3) {
  const lengths = [loopLength(loop)];
  let current = loop;
  for (let i = 0; i < steps; i++) {
    const r = shortenStep(current, { spacing: SPACING });
    current = r.loop;
    lengths.push(r.length);
    const status = flowStatus(lengths, epsilon);
    if (status !== 'moving') return { lengths, loop: current, status, steps: i + 1 };
  }
  return { lengths, loop: current, status: flowStatus(lengths, epsilon), steps };
}

describe('surfaces', () => {
  it('projects torus points back to their own parameters', () => {
    for (const [u, v] of [
      [0.3, 1.2],
      [-2.5, 3],
      [4, -1],
    ]) {
      const back = projectToSurface(TORUS, embed(TORUS, [u, v]), [u, v])!;
      expect(back[0]).toBeCloseTo(u, 10);
      expect(back[1]).toBeCloseTo(v, 10);
    }
  });

  it('returns null rather than NaN for points with no nearest surface point', () => {
    expect(projectToSurface(SPHERE, [0, 0, 0])).toBeNull();
    expect(projectToSurface(SPHERE, [NaN, 0, 1])).toBeNull();
    expect(projectToSurface(TORUS, [Infinity, 0, 0])).toBeNull();
    const axis = projectToSurface(TORUS, [0, 0, 0])!;
    expect(axis.every(Number.isFinite)).toBe(true);
  });

  it('measures a circle of latitude on the sphere and the equators of the torus exactly', () => {
    const a = 0.7;
    const circle = curve(SPHERE, capCircle(a, 0), 400);
    // Joined by great-circle arcs, which cut slightly inside a small circle.
    expect(loopLength(circle)).toBeLessThanOrEqual(TAU * Math.sin(a));
    expect(loopLength(circle)).toBeCloseTo(TAU * Math.sin(a), 2);
    const inner = curve(TORUS, (s) => [TAU * s, Math.PI]);
    expect(loopLength(inner)).toBeCloseTo(TAU * (TORUS.kind === 'torus' ? TORUS.R - TORUS.r : 0), 10);
    const tube = curve(TORUS, (s) => [0.4, TAU * s]);
    expect(loopLength(tube)).toBeCloseTo(TAU * 0.8, 10);
  });
});

describe('winding numbers on the torus', () => {
  it('reads (p, q) from the loop', () => {
    expect(windingNumbers(TORUS, curve(TORUS, (s) => [TAU * s, 0.5]).points)).toEqual([1, 0]);
    expect(windingNumbers(TORUS, curve(TORUS, (s) => [1, -TAU * s]).points)).toEqual([0, -1]);
    expect(windingNumbers(TORUS, curve(TORUS, (s) => [2 * TAU * s, 3 * TAU * s], 200).points)).toEqual([2, 3]);
    expect(windingNumbers(TORUS, curve(TORUS, (s) => [0.4 * Math.cos(TAU * s), 0.4 * Math.sin(TAU * s)]).points)).toEqual([0, 0]);
    expect(windingNumbers(SPHERE, curve(SPHERE, capCircle(0.5)).points)).toEqual([0, 0]);
  });

  it('works on wrapped input angles', () => {
    const raw = Array.from({ length: 40 }, (_, i) => [((TAU * i) / 40) % Math.PI, 0]);
    // Angles wrapped into [0, π) are ambiguous; properly wrapped ones into (−π, π] are not.
    const wrapped = Array.from({ length: 40 }, (_, i) => [Math.atan2(Math.sin((TAU * i) / 40), Math.cos((TAU * i) / 40)), 1]);
    expect(windingNumbers(TORUS, wrapped)).toEqual([1, 0]);
    expect(raw.length).toBe(40);
  });

  it('never changes under shortening steps', () => {
    for (const [p, q] of [
      [1, 0],
      [0, 1],
      [1, 1],
      [2, 0],
      [-1, 2],
      [0, 0],
    ]) {
      let loop = curve(TORUS, (s) => [p * TAU * s + 0.5 * Math.sin(TAU * s), q * TAU * s + 1.2 + 0.7 * Math.cos(TAU * s)], 200);
      expect(loop.winding).toEqual([p, q]);
      for (let i = 0; i < 400; i++) {
        loop = shortenStep(loop, { spacing: SPACING }).loop;
        expect(windingNumbers(TORUS, loop.points)).toEqual([p, q]);
        expect(loop.winding).toEqual([p, q]);
      }
    }
  });
});

describe('pulling loops tight', () => {
  it('never lengthens a loop', () => {
    const loops = [
      curve(SPHERE, capCircle(1.2)),
      curve(SPHERE, (s) => {
        const t = TAU * s;
        return [Math.cos(t), Math.sin(t), 0.6 * Math.sin(3 * t)];
      }),
      curve(TORUS, (s) => [TAU * s, 1.5 * Math.sin(TAU * s)]),
      curve(TORUS, (s) => [TAU * s + 0.3 * Math.sin(2 * TAU * s), TAU * s]),
    ];
    for (const start of loops) {
      const { lengths } = run(start, 1500);
      for (let i = 1; i < lengths.length; i++) expect(lengths[i]).toBeLessThanOrEqual(lengths[i - 1] * (1 + 1e-12));
    }
  });

  it('shrinks a small loop on the sphere to a point in finitely many steps', () => {
    const result = run(curve(SPHERE, capCircle(0.4)), 20_000);
    expect(result.status).toBe('shrunk');
    expect(result.lengths[result.lengths.length - 1]).toBeLessThan(1e-3);
  });

  it('shrinks every loop on the sphere, even a great circle and a wiggly one', () => {
    const equator = curve(SPHERE, (s) => [Math.cos(TAU * s), Math.sin(TAU * s), 0]);
    const wiggly = curve(SPHERE, (s) => {
      const t = TAU * s;
      return [Math.cos(t), Math.sin(t), 0.5 * Math.sin(3 * t)];
    });
    for (const loop of [equator, wiggly]) expect(run(loop, 40_000).status).toBe('shrunk');
  });

  it('shrinks a (0, 0) loop on the torus', () => {
    const loop = curve(TORUS, (s) => [0.6 * Math.cos(TAU * s), 0.6 * Math.sin(TAU * s)]);
    expect(loop.winding).toEqual([0, 0]);
    expect(run(loop, 20_000).status).toBe('shrunk');
  });

  it('snags a (1, 0) loop on the inner equator, at length 2π(R − r) and never below it', () => {
    // On this torus u runs round the central hole and the metric is (R + r cos v)² du² + r² dv², so a
    // loop round the hole is at least 2π(R − r) long (the inner equator), longer than the tube circle 2πr.
    const loop = curve(TORUS, (s) => [TAU * s, 1.3 + 0.8 * Math.sin(TAU * s)]);
    const bound = torusLowerBound(2, 0.8, 1, 0);
    expect(bound).toBeCloseTo(TAU * 1.2, 12);
    const { lengths, status, loop: final } = run(loop, 30_000);
    expect(status).toBe('snagged');
    for (const L of lengths) expect(L).toBeGreaterThanOrEqual(bound - 1e-9);
    expect(lengths[lengths.length - 1]).toBeLessThan(bound * 1.001);
    // It settles on the inner equator, v = π.
    for (const [, v] of final.points) expect(Math.cos(v)).toBeLessThan(-0.99);
  });

  it('snags a tube loop (0, 1) at 2πr and a twice-round loop at twice the inner equator', () => {
    const tube = run(curve(TORUS, (s) => [0.3 * Math.sin(TAU * s), TAU * s]), 30_000);
    expect(tube.status).toBe('snagged');
    expect(tube.lengths[tube.lengths.length - 1]).toBeCloseTo(TAU * 0.8, 2);
    const twice = run(curve(TORUS, (s) => [2 * TAU * s, 1 + 0.5 * Math.sin(TAU * s)], 200), 30_000);
    expect(twice.status).toBe('snagged');
    expect(twice.lengths[twice.lengths.length - 1]).toBeGreaterThanOrEqual(torusLowerBound(2, 0.8, 2, 0) - 1e-9);
    expect(twice.lengths[twice.lengths.length - 1]).toBeLessThan(torusLowerBound(2, 0.8, 2, 0) * 1.002);
  });

  it('keeps every (p, q) loop above the flat-torus bound', () => {
    const { lengths } = run(curve(TORUS, (s) => [TAU * s, TAU * s + 0.4 * Math.sin(TAU * s)], 200), 5000);
    const bound = torusLowerBound(2, 0.8, 1, 1);
    for (const L of lengths) expect(L).toBeGreaterThan(bound);
  });

  it('pulls a loop on the 3-sphere tight too', () => {
    // A great circle of S³ in ℝ⁴ (the sphere code works in any dimension).
    const s3: SurfaceSpec = { kind: 'sphere', radius: 1 };
    const loop = curve(s3, (s) => [Math.cos(TAU * s), 0, Math.sin(TAU * s), 0]);
    expect(run(loop, 40_000).status).toBe('shrunk');
  });

  it('handles degenerate loops without NaN', () => {
    const same = loopFromPoints(TORUS, Array.from({ length: 10 }, () => [1, 2]), SPACING)!;
    expect(loopLength(same)).toBe(0);
    const step = shortenStep(same, { spacing: SPACING });
    expect(step.stalled).toBe(true);
    expect(step.length).toBe(0);
    expect(flowStatus([0], 1e-3)).toBe('shrunk');
    const point = loopFromPoints(SPHERE, [[0, 0, 2]], SPACING)!;
    expect(loopLength(point)).toBe(0);
    expect(point.points.every((p) => p.every(Number.isFinite))).toBe(true);
    expect(loopFromPoints(SPHERE, [[0, 0, 0]], SPACING)).toBeNull();
    expect(loopFromPoints(TORUS, [], SPACING)).toBeNull();
    expect(loopLength(resampleLoop({ surface: SPHERE, points: [[1, 0, 0]], winding: [0, 0] }, SPACING))).toBe(0);
    // Two antipodal points: the joining arc is ambiguous, but nothing should break.
    const antipodal = loopFromPoints(SPHERE, [
      [1, 0, 0],
      [-1, 0, 0],
    ], SPACING)!;
    expect(Number.isFinite(loopLength(antipodal))).toBe(true);
  });
});

describe('rubber bands round holes', () => {
  const outer: Outer = { kind: 'rect', xMin: -4, xMax: 4, yMin: -3, yMax: 3 };
  const square = (h: number) => [
    { x: -h, y: -h },
    { x: h, y: -h },
    { x: h, y: h },
    { x: -h, y: h },
  ];
  const shrink = (start: { x: number; y: number }[], holes: Hole[], steps = 20_000) => {
    let band = start;
    const lengths = [bandLength(band)];
    for (let i = 0; i < steps; i++) {
      band = bandStep(band, holes, outer, 0.05);
      lengths.push(bandLength(band));
      if (flowStatus(lengths, 0.05) !== 'moving') break;
    }
    return { band, lengths, status: flowStatus(lengths, 0.05) };
  };

  it('counts windings round a point', () => {
    const band = prepareBand(square(1), [], outer, 0.05);
    expect(windingAround(band, { x: 0, y: 0 })).toBe(1);
    expect(windingAround(band, { x: 2, y: 0 })).toBe(0);
    expect(windingAround([...band].reverse(), { x: 0, y: 0 })).toBe(-1);
    expect(windingAround(band, band[0])).toBeNull();
  });

  it('shrinks a band with nothing inside it to a point', () => {
    const { status, lengths } = shrink(prepareBand(square(1.5), [{ x: 3, y: 2, r: 0.4 }], outer, 0.05), [{ x: 3, y: 2, r: 0.4 }]);
    expect(status).toBe('shrunk');
    for (let i = 1; i < lengths.length; i++) expect(lengths[i]).toBeLessThanOrEqual(lengths[i - 1] + 1e-6);
  });

  it('catches on a hole it goes round, hugging the rim', () => {
    const hole = { x: 0.3, y: -0.2, r: 0.4 };
    const start = prepareBand(square(1.5), [hole], outer, 0.05);
    const { status, band, lengths } = shrink(start, [hole]);
    expect(status).toBe('snagged');
    expect(windingAround(band, hole)).toBe(1);
    const L = lengths[lengths.length - 1];
    expect(L).toBeGreaterThan(TAU * hole.r * 0.99);
    expect(L).toBeLessThan(TAU * hole.r * 1.02);
  });

  it('wraps two holes in their convex hull', () => {
    const holes = [
      { x: -1, y: 0, r: 0.4 },
      { x: 1, y: 0, r: 0.4 },
    ];
    const { status, band, lengths } = shrink(prepareBand(square(2), holes, outer, 0.05), holes);
    expect(status).toBe('snagged');
    expect(holes.map((h) => windingAround(band, h))).toEqual([1, 1]);
    // Hull of two discs: two straight sides of length 2 plus a full circle of radius 0.4.
    expect(lengths[lengths.length - 1]).toBeCloseTo(4 + TAU * 0.4, 1);
  });

  it('passes a hole on one side when a side of the band runs across it', () => {
    const hole = { x: 0, y: -1.5, r: 0.5 };
    // The bottom side y = −1.5 runs straight through the hole's centre: the band must go round it, not through it.
    const band = prepareBand(square(1.5), [hole], outer, 0.05);
    for (const p of band) expect(Math.hypot(p.x - hole.x, p.y - hole.y)).toBeGreaterThanOrEqual(hole.r * (1 - 1e-6));
    const w = windingAround(band, hole);
    expect(w === 0 || w === 1).toBe(true);
  });

  it('stays inside a disc, and handles tiny or empty bands', () => {
    const disc: Outer = { kind: 'disc', R: 2 };
    const band = prepareBand(square(3), [], disc, 0.05);
    for (const p of band) expect(Math.hypot(p.x, p.y)).toBeLessThanOrEqual(2 + 1e-9);
    expect(prepareBand([], [], disc, 0.05)).toEqual([]);
    expect(bandLength([])).toBe(0);
    const dot = bandStep([{ x: 0, y: 0 }], [], disc, 0.05);
    expect(dot).toHaveLength(1);
    const collapsed = bandStep(Array.from({ length: 8 }, () => ({ x: 1, y: 1 })), [], disc, 0.05);
    expect(collapsed.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))).toBe(true);
  });
});

describe('two balls make a sphere', () => {
  it('sends the poles to the centres and the equator to the boundary', () => {
    expect(toBalls([1, 0, 0, 0])).toEqual({ ball: 'A', position: [0, 0, 0] });
    expect(toBalls([-1, 0, 0, 0])).toEqual({ ball: 'B', position: [0, 0, 0] });
    const edge = toBalls([0, 0, 1, 0])!;
    expect(edge.position[1]).toBeCloseTo(1, 12);
    expect(toBalls([0, 0, 0, 0])).toBeNull();
    expect(toBalls([NaN, 1, 0])).toBeNull();
  });

  it('round-trips between the sphere and the balls', () => {
    for (const p of [
      [0.3, -0.5, 0.7, 0.4],
      [-0.9, 0.1, 0.2, -0.3],
      [0.2, 0.9, -0.1],
    ]) {
      const unit = p.map((c) => c / Math.hypot(...p));
      const b = toBalls(unit)!;
      const back = fromBall(b.ball, b.position);
      back.forEach((c, i) => expect(c).toBeCloseTo(unit[i], 12));
    }
  });

  it('glues the boundaries point to point: crossing out of A comes into B at the same place', () => {
    const a = [1, 0, 0, 0];
    const d = [0, 0.6, -0.3, 0.74];
    const before = toBalls(greatCircle(a, d, Math.PI / 2 - 1e-7)!)!;
    const after = toBalls(greatCircle(a, d, Math.PI / 2 + 1e-7)!)!;
    expect(before.ball).toBe('A');
    expect(after.ball).toBe('B');
    before.position.forEach((c, i) => expect(c).toBeCloseTo(after.position[i], 6));
    expect(Math.hypot(...before.position)).toBeCloseTo(1, 6);
    // Carrying on past the boundary of A is the same as entering B.
    const past = fromBall('A', [0, 1.3, 0]);
    const inB = toBalls(past)!;
    expect(inB.ball).toBe('B');
    expect(inB.position[1]).toBeCloseTo(0.7, 12);
  });

  it('follows great circles that close up after a full turn', () => {
    const p = [0.5, 0.5, 0.5, 0.5];
    const q = greatCircle(p, [1, 0, 0, 0], 2 * Math.PI)!;
    q.forEach((c, i) => expect(c).toBeCloseTo(p[i], 12));
    expect(Math.hypot(...greatCircle(p, [0, 1, 0, 0], 1.234)!)).toBeCloseTo(1, 12);
    expect(greatCircle(p, p, 1)).toBeNull();
  });
});
