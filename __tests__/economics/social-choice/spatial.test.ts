import { describe, expect, it } from 'vitest';
import {
  beats,
  bestResponse1D,
  electorate,
  gaussianOffsets,
  makeYeeEvaluator,
  mckelveyPath,
  median,
  medianLines,
  rankByDistance,
  supporters,
  voteShares1D,
  voterLine,
  yolk,
  type Point,
} from '@/lib/economics/social-choice/spatial';

describe('spatial voting', () => {
  it('ranks candidates by distance', () => {
    const cands: Point[] = [[0, 0], [3, 0], [1, 1]];
    expect(rankByDistance(cands, 2.6, 0)).toEqual([1, 2, 0]);
  });

  it('lays out a centred, unit-spread Gaussian sample', () => {
    const o = gaussianOffsets(400);
    const mx = o.reduce((s, p) => s + p[0], 0) / o.length;
    const my = o.reduce((s, p) => s + p[1], 0) / o.length;
    const vx = o.reduce((s, p) => s + p[0] ** 2, 0) / o.length;
    expect(Math.abs(mx)).toBeLessThan(0.05);
    expect(Math.abs(my)).toBeLessThan(0.05);
    expect(vx).toBeGreaterThan(0.85);
    expect(vx).toBeLessThan(1.1);
  });

  it('elects the candidate at the centre of a symmetric electorate under every rule', () => {
    const cands: Point[] = [[0, 0], [1.2, 0], [-1.2, 0]];
    const ev = makeYeeEvaluator(cands, gaussianOffsets(200), 0.6);
    ev.tally(0, 0.05);
    for (const rule of ['borda', 'condorcet', 'approval', 'runoff'] as const) expect(ev.winner(rule)).toBe(0);
  });

  it('shows the spoiler effect under plurality but not the Condorcet rule', () => {
    // A alone on the left; B and its clone B′ split the right
    const cands: Point[] = [[-1, 0], [0.9, 0.15], [0.9, -0.15]];
    const ev = makeYeeEvaluator(cands, gaussianOffsets(300), 1);
    ev.tally(0.3, 0);
    expect(ev.winner('plurality')).toBe(0);
    expect(ev.winner('condorcet')).not.toBe(0);
    const e = electorate(cands, 0.3, 0, gaussianOffsets(300), 1);
    expect(Array.from(e.profile.counts).reduce((a, b) => a + b, 0)).toBe(300);
  });

  it('splits a line between two candidates at the midpoint', () => {
    const voters = voterLine('uniform', 100);
    const [a, b] = voteShares1D(voters, [0.2, 0.6]);
    expect(a).toBeCloseTo(0.4, 2);
    expect(b).toBeCloseTo(0.6, 2);
    expect(voteShares1D(voters, [0.5, 0.5])).toEqual([0.5, 0.5]);
  });

  it('moves a candidate next to its rival on the side with more voters', () => {
    const voters = voterLine('uniform', 101);
    const grid = Array.from({ length: 101 }, (_, i) => i / 100);
    const x = bestResponse1D(voters, [0.9, 0.3], 0, grid);
    expect(x).toBeGreaterThan(0.3);
    expect(x).toBeLessThan(0.33);
  });

  it('has a skewed electorate whose median is off-centre', () => {
    expect(median(voterLine('centrist', 101))).toBeCloseTo(0.5, 3);
    expect(median(voterLine('skewed', 101))).toBeLessThan(0.4);
  });

  it('finds a zero-radius yolk when a median voter sits at a symmetric centre (Plott)', () => {
    const voters: Point[] = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
    const y = yolk(voters);
    expect(y.radius).toBeLessThan(1e-5);
    expect(Math.hypot(...y.center)).toBeLessThan(1e-5);
    // the centre beats any other point
    expect(beats(voters, [0, 0], [0.3, 0.2])).toBe(true);
  });

  it('has a positive yolk radius for a triangle of voters, and every median line touches it', () => {
    const voters: Point[] = [[0, 0], [4, 0], [0, 3]];
    const y = yolk(voters);
    expect(y.radius).toBeGreaterThan(0.1);
    for (const { u, c } of medianLines(voters, 36)) {
      expect(Math.abs(y.center[0] * u[0] + y.center[1] * u[1] - c)).toBeLessThanOrEqual(y.radius + 1e-6);
    }
  });

  it('builds a chain of majority wins from anywhere to anywhere (McKelvey)', () => {
    const voters: Point[] = [[0, 0], [4, 0], [1, 3], [3, 3.5], [2, -1]];
    const start: Point = [2, 1];
    const target: Point = [14, 12];
    const path = mckelveyPath(voters, start, target);
    expect(path[path.length - 1]).toEqual(target);
    for (let i = 1; i < path.length; i++) expect(supporters(voters, path[i], path[i - 1])).toBeGreaterThanOrEqual(3);
  });
});
