import { describe, expect, it } from 'vitest';
import {
  exponentSums,
  formatF,
  freeReduce,
  lassoLoop,
  liftToTree,
  loopWord,
  parseF,
  reducedWords,
  reductionSteps,
  sameWord,
  torusWord,
  treePosition,
  type FWord,
} from '@/lib/topology/freeGroup';
import { foldIntoSquare, type Pt } from '@/lib/topology/plane-curves';

const W = (s: string): FWord => parseF(s)!;
const P: Pt[] = [
  [-0.5, 0],
  [0, 0.1],
  [0.5, 0],
];
const BASE: Pt = [0.05, -0.85];

describe('free reduction', () => {
  it('cancels adjacent inverse pairs, nested ones too', () => {
    expect(formatF(freeReduce(W('abB A')))).toBe('e');
    expect(formatF(freeReduce(W('abBcCa')))).toBe('a²');
    expect(formatF(freeReduce(W('aba⁻¹b⁻¹')))).toBe('aba⁻¹b⁻¹');
    expect(formatF(W('aaab⁻¹b⁻¹'))).toBe('a³b⁻²');
  });
  it('shows one cancellation per step and ends at the reduced word', () => {
    const steps = reductionSteps(W('abcCBa'));
    expect(steps.map((s) => formatF(s.word))).toEqual(['abcc⁻¹b⁻¹a', 'abb⁻¹a', 'a²']);
    expect(steps[steps.length - 1].cancelAt).toBe(-1);
  });
  it('counts exponent sums', () => {
    expect(exponentSums(W('aba⁻¹b⁻¹'), 2)).toEqual([0, 0]);
    expect(exponentSums(W('aab⁻¹c'), 3)).toEqual([2, -1, 1]);
  });
});

describe('loops in the punctured plane', () => {
  it('an anticlockwise circle round a puncture reads as its letter', () => {
    const circle: Pt[] = Array.from({ length: 64 }, (_, k) => [P[0][0] + 0.2 * Math.cos(-Math.PI / 2 + (2 * Math.PI * k) / 64), P[0][1] + 0.2 * Math.sin(-Math.PI / 2 + (2 * Math.PI * k) / 64)]);
    expect(formatF(loopWord(circle, P).word)).toBe('a');
    expect(formatF(loopWord(circle.slice().reverse(), P).word)).toBe('a⁻¹');
  });

  it('lasso loops read back the words they were built from', () => {
    for (const s of ['a', 'ab', 'ba', 'aba⁻¹b⁻¹', 'cab⁻¹', 'a⁻¹a⁻¹c', 'bcb⁻¹']) {
      const w = W(s);
      expect(formatF(freeReduce(loopWord(lassoLoop(w, P, BASE), P).word))).toBe(formatF(freeReduce(w)));
    }
  });

  it('ab and ba circle each puncture once but are not homotopic', () => {
    const ab = freeReduce(loopWord(lassoLoop(W('ab'), P, BASE), P).word);
    const ba = freeReduce(loopWord(lassoLoop(W('ba'), P, BASE), P).word);
    expect(exponentSums(ab, 3)).toEqual(exponentSums(ba, 3));
    expect(sameWord(ab, ba)).toBe(false);
  });

  it('a loop that never goes above a puncture has the empty word', () => {
    const low: Pt[] = [BASE, [-0.9, -0.5], [0.9, -0.5]];
    expect(loopWord(low, P).word).toHaveLength(0);
  });
});

describe('the torus', () => {
  it('reads (m, n) from a path in the covering plane, in any order', () => {
    const t = torusWord([
      [0.5, 0.5],
      [1.5, 0.5],
      [1.5, 1.5],
      [0.5, 1.5],
      [0.5, 0.5],
    ]);
    expect(formatF(t.word)).toBe('aba⁻¹b⁻¹');
    expect([t.m, t.n]).toEqual([0, 0]);
    const s = torusWord([
      [0.5, 0.5],
      [2.5, 1.5],
    ]);
    expect([s.m, s.n]).toEqual([2, 1]);
  });
});

describe('the tree of the figure eight', () => {
  it('has 1 + 4 + 12 + 36 vertices to depth 3, all at different places', () => {
    const words = reducedWords(3);
    expect(words.length).toBe(53);
    const seen = new Set(words.map((w) => treePosition(w).map((x) => x.toFixed(9)).join(',')));
    expect(seen.size).toBe(53);
  });
  it('a loop lifts to a closed path exactly when its word reduces to e', () => {
    const lift = liftToTree(W('aba⁻¹b⁻¹'));
    expect(lift[lift.length - 1].length).toBe(4);
    const back = liftToTree(W('abb⁻¹a⁻¹'));
    expect(back[back.length - 1].length).toBe(0);
  });
});

describe('foldIntoSquare', () => {
  it('splits a loop round the torus at every seam and keeps each piece in the square', () => {
    const pieces = foldIntoSquare([
      [0.5, 0.5],
      [1.5, 0.5],
      [1.5, 1.5],
      [0.5, 1.5],
      [0.5, 0.5],
    ]);
    // Each of the four sides crosses one seam, so each becomes two pieces.
    expect(pieces.length).toBe(8);
    for (const piece of pieces)
      for (const [x, y] of piece) {
        expect(x).toBeGreaterThanOrEqual(-1e-12);
        expect(x).toBeLessThanOrEqual(1 + 1e-12);
        expect(y).toBeGreaterThanOrEqual(-1e-12);
        expect(y).toBeLessThanOrEqual(1 + 1e-12);
      }
  });
});
