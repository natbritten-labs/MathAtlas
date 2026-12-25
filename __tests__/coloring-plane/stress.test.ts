import { describe, expect, it } from 'vitest';
import { checkCertificate } from '@/lib/coloring-plane/certificate';
import { vectorsV } from '@/lib/coloring-plane/constructions';
import { isProper, unitDistanceGraph } from '@/lib/coloring-plane/graph';
import { add, HALF_SPINDLE_TURN, merge, ORIGIN, rotateAbout, SIXTH, SPINDLE_TURN, unitApart, type Point } from '@/lib/coloring-plane/points';
import { seeded } from '@/lib/coloring-plane/near';
import { clausesOf, ColoringSolver, type ColoringProblem } from '@/lib/coloring-plane/solver';

/** Written for this file only: count upward through all k^n colorings and test each against the whole question. */
function bruteForce({ n, edges, k, fixed = [], notAllEqual = [] }: ColoringProblem): boolean {
  if (n === 0) return true;
  if (k === 0) return false;
  const colors = Array<number>(n).fill(0);
  for (;;) {
    if (edges.every(([a, b]) => colors[a] !== colors[b]) && fixed.every(([v, c]) => colors[v] === c) && notAllEqual.every((s) => new Set(s.map((v) => colors[v])).size > 1)) return true;
    let i = 0;
    while (i < n && ++colors[i] === k) colors[i++] = 0;
    if (i === n) return false;
  }
}

function agree(p: ColoringProblem, say: string) {
  const solver = new ColoringSolver(p, { logProof: true });
  // A tiny memory makes it forget clauses all the time, which the pages only reach on big graphs.
  (solver as unknown as { keepLimit: number }).keepLimit = 5;
  const r = solver.run();
  expect(r.status, say).toBe(bruteForce(p) ? 'colorable' : 'impossible');
  if (r.colors) {
    expect(isProper(p, r.colors, p.k), say).toBe(true);
    for (const [v, c] of p.fixed ?? []) expect(r.colors[v], say).toBe(c);
  } else expect(checkCertificate(clausesOf(p), solver.proof).ok, say).toBe(true);
}

describe('the solver against counting through every coloring', () => {
  it('agrees on the empty corners of the question', () => {
    agree({ n: 0, edges: [], k: 3 }, 'no points');
    agree({ n: 0, edges: [], k: 0 }, 'no points, no colors');
    agree({ n: 1, edges: [], k: 1 }, 'one point');
    agree({ n: 1, edges: [], k: 0 }, 'one point, no colors');
    agree({ n: 5, edges: [], k: 1 }, 'isolated points');
    agree({ n: 3, edges: [[0, 1], [0, 1], [1, 0]], k: 2 }, 'an edge three times');
    agree({ n: 3, edges: [[0, 1], [0, 1]], k: 1 }, 'an edge with one color');
    agree({ n: 2, edges: [[1, 1]], k: 4 }, 'a point joined to itself');
    agree({ n: 2, edges: [], k: 3, fixed: [[0, 1], [0, 2]] }, 'one point fixed twice');
    agree({ n: 2, edges: [], k: 2, fixed: [[0, 2]] }, 'a color that does not exist');
    agree({ n: 2, edges: [], k: 3, notAllEqual: [[1]] }, 'a set of one');
  });

  it('agrees on random questions with fixed colors and forbidden triples', () => {
    const random = seeded(2026);
    const upTo = (m: number) => Math.floor(random() * m);
    for (let t = 0; t < 700; t++) {
      const n = 1 + upTo(7);
      const k = 1 + upTo(4);
      const share = random();
      const edges: [number, number][] = [];
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (random() < share) edges.push(random() < 0.5 ? [a, b] : [b, a]);
      const fixed = Array.from({ length: upTo(3) }, (): [number, number] => [upTo(n), upTo(k)]);
      const notAllEqual = Array.from({ length: upTo(4) }, () => [upTo(n), upTo(n), upTo(n)]);
      agree({ n, edges, k, fixed, notAllEqual }, `question ${t}`);
    }
  });

  it('knows complete graphs and odd wheels', () => {
    for (let n = 2; n <= 6; n++) {
      const edges: [number, number][] = [];
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) edges.push([a, b]);
      expect(new ColoringSolver({ n, edges, k: n }).run().status).toBe('colorable');
      expect(new ColoringSolver({ n, edges, k: n - 1 }).run().status).toBe('impossible');
    }
    const wheel = (rim: number): [number, number][] => Array.from({ length: rim }, (_, i): [number, number][] => [[i, (i + 1) % rim], [i, rim]]).flat();
    for (const rim of [5, 7, 9]) {
      expect(new ColoringSolver({ n: rim + 1, edges: wheel(rim), k: 3 }).run().status).toBe('impossible');
      expect(new ColoringSolver({ n: rim + 1, edges: wheel(rim), k: 4 }).run().status).toBe('colorable');
    }
  });
});

describe('graphs grown by many exact turns', () => {
  const everyPair = (points: readonly Point[]) => points.flatMap((p, i) => points.slice(i + 1).map((q, j) => [i, i + 1 + j] as const).filter(([a, b]) => unitApart(points[a], points[b])));

  it('keep every edge, however large the whole numbers in the coordinates become', () => {
    const steps = vectorsV();
    let points: Point[] = [ORIGIN, steps[0], steps[7]];
    for (let i = 0; i < 18; i++) {
      const center = points[points.length - 1];
      const turn = [SPINDLE_TURN, HALF_SPINDLE_TURN, SIXTH][i % 3];
      points = merge(points.slice(-5), points.slice(-5).map((p) => rotateAbout(p, center, turn)), [add(center, steps[(5 * i) % 30])]);
      expect(unitDistanceGraph(points).edges.length, `after ${i + 1} turns`).toBe(everyPair(points).length);
    }
  });

  it('agree with every pair on random sets of sums, near misses included', () => {
    const random = seeded(5);
    const steps = vectorsV();
    for (let t = 0; t < 12; t++) {
      let points: Point[] = [ORIGIN];
      while (points.length < 45) points = merge(points, [add(points[Math.floor(random() * points.length)], steps[Math.floor(random() * 30)])]);
      const sorted = (e: readonly (readonly [number, number])[]) => e.map((x) => x.join()).sort();
      expect(sorted(unitDistanceGraph(points).edges)).toEqual(sorted(everyPair(points)));
    }
  });
});
