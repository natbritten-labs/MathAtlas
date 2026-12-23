import { it, expect } from 'vitest';
import { solid, slice, rotate, cube, project } from './geometry';
it('constructs the six regular edge graphs on the unit three-sphere', () => {
  [
    [5, 10],
    [16, 32],
    [8, 24],
    [24, 96],
    [600, 1200],
    [120, 720],
  ].forEach(([v, e], i) => {
    const s = solid(i);
    expect(s.points.length).toBe(v);
    expect(s.edges.length).toBe(e);
    const degree = Array(v).fill(0);
    for (const [a, b] of s.edges) {
      degree[a]++;
      degree[b]++;
    }
    expect(new Set(degree)).toEqual(new Set([(2 * e) / v]));
    for (const p of s.points) expect(Math.hypot(...p)).toBeCloseTo(1);
  });
});
it('cuts a cube at the center and boundary and misses beyond', () => {
  for (const h of [0, 0.5, -0.5]) {
    expect(slice([], h).points).toHaveLength(8);
    expect(slice([], h).edges).toHaveLength(12);
  }
  expect(slice([], 0.51).points).toHaveLength(0);
  const diagonal = [0, 0, 0, 45, 35.264389682754654, 30];
  expect(slice(diagonal, 0).points).toHaveLength(6);
  expect(slice(diagonal, 0.75).points).toHaveLength(4);
});
it('preserves lengths and distinguishes projections', () => {
  expect(Math.hypot(...rotate([1, 2, 3, 4], [15, 30, 45, 60, 75, 90]))).toBeCloseTo(Math.sqrt(30));
  expect(project([1, 0, 0, 0], 2)[0]).toBe(1);
  expect(cube(8).edges).toHaveLength(1024);
});
