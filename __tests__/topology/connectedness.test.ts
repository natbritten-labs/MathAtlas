import { describe, expect, it } from 'vitest';
import { backgroundComponents, bisection, components, crossings, crossingsInDisc, gridFromRows, heightRange, levelAngle, pathBetween, wobble, type Bump } from '@/lib/topology/connectedness';

describe('components of a painted grid', () => {
  const diagonal = gridFromRows(['#...', '.#..', '..#.', '...#']);

  it('counts a diagonal as four pieces with edges, one with corners', () => {
    expect(components(diagonal, 4).count).toBe(4);
    expect(components(diagonal, 8).count).toBe(1);
  });

  it('pairs the rules so a ring separates inside from outside', () => {
    const ring = gridFromRows(['.#.', '#.#', '.#.']);
    // As closed squares (8) the diamond is one closed curve with an inside: two background parts.
    expect(components(ring, 8).count).toBe(1);
    expect(backgroundComponents(ring, 8)).toBe(2);
    // As open squares (4) it is four separate squares, and the background is one piece.
    expect(components(ring, 4).count).toBe(4);
    expect(backgroundComponents(ring, 4)).toBe(1);
  });

  it('finds a path inside a component and none between components', () => {
    expect(pathBetween(diagonal, 8, 0, 15)).toEqual([0, 5, 10, 15]);
    expect(pathBetween(diagonal, 4, 0, 15)).toBeNull();
  });
});

describe('the topologist’s sine curve', () => {
  it('crosses each height of the segment ever more often near 0', () => {
    expect(crossings(0, 1 / (10 * Math.PI) - 1e-9, 1)).toBe(10);
    expect(crossingsInDisc(0.5, 0.1, 1e-6)).toBeGreaterThan(crossingsInDisc(0.5, 0.1, 1e-3));
    // At the ends of the segment the curve touches the line once per period, not twice.
    expect(crossings(1, 1 / (10 * Math.PI) - 1e-9, 1)).toBe(5);
    expect(crossings(-1, 1 / (10 * Math.PI) - 1e-9, 1)).toBe(5);
    expect(crossingsInDisc(1, 0.1, 1e-4)).toBe(crossings(1, 1e-4, 0.1));
  });

  it('keeps oscillating over the whole of [−1, 1] however late the path', () => {
    for (const t of [0.9, 0.99, 0.999]) expect(heightRange(t, 1 - t)).toEqual([-1, 1]);
  });
});

describe('intermediate value theorem', () => {
  it('bisects to √2', () => {
    const steps = bisection((x) => x * x - 2, 0, 2)!;
    expect(steps[steps.length - 1].mid).toBeCloseTo(Math.SQRT2, 10);
    expect(bisection((x) => x * x + 1, -1, 1)).toBeNull();
    // A zero at either endpoint is returned rather than halved away.
    const left = bisection((x) => x, 0, 1)!;
    expect(left[left.length - 1].mid).toBe(0);
    expect(left[left.length - 1].fMid).toBe(0);
    const right = bisection((x) => x - 1, 0, 1)!;
    expect(right[right.length - 1].mid).toBe(1);
  });

  it('levels a table on any floor of bumps: g(θ + 90°) = −g(θ), and a zero in between', () => {
    const bumps: Bump[] = [
      { x: 0.7, y: 0.2, h: 0.3, w: 0.3 },
      { x: -0.4, y: 0.8, h: -0.2, w: 0.4 },
      { x: -0.6, y: -0.5, h: 0.25, w: 0.25 },
    ];
    for (const t of [0, 0.3, 1.1]) expect(wobble(bumps, t + Math.PI / 2)).toBeCloseTo(-wobble(bumps, t), 12);
    const { theta } = levelAngle(bumps);
    expect(theta).toBeGreaterThanOrEqual(0);
    expect(theta).toBeLessThanOrEqual(Math.PI / 2);
    expect(Math.abs(wobble(bumps, theta))).toBeLessThan(1e-9);
  });
});
