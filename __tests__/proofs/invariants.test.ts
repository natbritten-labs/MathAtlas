import { describe, expect, it } from 'vitest';
import {
  EIGHT_TOTAL,
  blankDistance,
  eightExplorationRunning,
  inversions,
  invariant,
  movableSquares,
  permutationParity,
  scramble,
  slide,
  solvedPosition,
  startEightExploration,
  stepEightExploration,
  swappedPosition,
} from '@/lib/proofs/fifteenPuzzle';
import { colourCounts, findTiling, fullBoard, isDark, toggleSquare, MAX_BOARD } from '@/lib/proofs/dominoTiling';
import { countI, muMoves, searchMu, MU_MAX_LENGTH, MU_START } from '@/lib/proofs/muPuzzle';
import { inversionCount, moveAcross, rivalryGraph, sameSidePairs, swapIfInverted, unhappy, rivalsOnSide } from '@/lib/proofs/monovariants';

describe('the 15-puzzle invariant', () => {
  it('solved is even, the 14–15 swap is odd', () => {
    for (const size of [3, 4, 5]) {
      expect(invariant(solvedPosition(size), size)).toBe(0);
      expect(invariant(swappedPosition(size), size)).toBe(1);
    }
    expect(swappedPosition(4).slice(12)).toEqual([13, 15, 14, 0]);
  });

  it('every slide preserves the invariant, through long scrambles', () => {
    for (const size of [3, 4]) {
      let pos = swappedPosition(size);
      for (let m = 0; m < 500; m++) {
        const options = movableSquares(pos, size);
        const next = slide(pos, size, options[m % options.length]);
        expect(permutationParity(next)).not.toBe(permutationParity(pos));
        expect(Math.abs(blankDistance(next, size) - blankDistance(pos, size))).toBe(1);
        expect(invariant(next, size)).toBe(1);
        pos = next;
      }
      expect(invariant(scramble(size, 300, 7), size)).toBe(0);
    }
    const pos = solvedPosition(4);
    expect(slide(pos, 4, 0)).toEqual(pos);
  });

  it('agrees with the inversions-plus-blank-row form on a 4 × 4 board', () => {
    for (let seed = 1; seed < 50; seed++) {
      const p = seed % 2 ? scramble(4, 80 + seed, seed) : slide(swappedPosition(4), 4, 11);
      const rowFromBottom = 4 - Math.floor(p.indexOf(0) / 4);
      expect((inversions(p) + rowFromBottom) % 2 === 1).toBe(invariant(p, 4) === 0);
    }
  });

  it('the 3 × 3 puzzle reaches exactly half of the 9! positions, all with even invariant', () => {
    let s = startEightExploration();
    let chunks = 0;
    while (eightExplorationRunning(s)) {
      s = stepEightExploration(s, 20000);
      chunks++;
    }
    expect(s.reached).toBe(EIGHT_TOTAL / 2);
    expect(s.evenInvariant).toBe(EIGHT_TOTAL / 2);
    expect(s.depth).toBe(31);
    expect(chunks).toBeGreaterThan(1);
  });
});

describe('domino tilings', () => {
  it('a full 8 × 8 board tiles with 32 dominoes; opposite corners removed does not', () => {
    const full = findTiling(fullBoard(8, 8));
    expect(full.tiling).toHaveLength(32);
    let b = toggleSquare(fullBoard(8, 8), 0, 0);
    b = toggleSquare(b, 7, 7);
    expect(colourCounts(b)).toEqual({ dark: 32, light: 30 });
    const r = findTiling(b);
    expect(r.tiling).toBeNull();
    expect(r.maxDominoes).toBe(30);
    expect(r.hall!.neighbours.length).toBeLessThan(r.hall!.blocked.length);
  });

  it('Gomory: removing any dark and any light square from 8 × 8 leaves a tileable board', () => {
    const squares = Array.from({ length: 64 }, (_, i) => [Math.floor(i / 8), i % 8] as const);
    for (const [r1, c1] of squares.filter(([r, c]) => isDark(r, c)))
      for (const [r2, c2] of squares.filter(([r, c]) => !isDark(r, c))) {
        const b = toggleSquare(toggleSquare(fullBoard(8, 8), r1, c1), r2, c2);
        const t = findTiling(b).tiling;
        expect(t).toHaveLength(31);
      }
  });

  it('tilings are genuine, and balanced boards can still fail with a Hall certificate', () => {
    // Cut off the top-left corner square's two neighbours: colours balance, but the corner is isolated.
    let b = fullBoard(4, 4);
    b = toggleSquare(b, 0, 1);
    b = toggleSquare(b, 1, 0);
    expect(colourCounts(b).light).toBe(colourCounts(b).dark + 2);
    b = toggleSquare(b, 2, 2);
    b = toggleSquare(b, 3, 3);
    const counts = colourCounts(b);
    expect(counts.dark).toBe(counts.light);
    const r = findTiling(b);
    expect(r.tiling).toBeNull();
    const { blocked, neighbours } = r.hall!;
    expect(neighbours.length).toBeLessThan(blocked.length);
    for (let rows = 1; rows <= MAX_BOARD; rows++)
      for (let cols = 1; cols <= MAX_BOARD; cols++) {
        const t = findTiling(fullBoard(rows, cols));
        if ((rows * cols) % 2) expect(t.tiling).toBeNull();
        else {
          expect(t.tiling).toHaveLength((rows * cols) / 2);
          for (const [a, c] of t.tiling!) {
            const d = Math.abs(a - c);
            expect(d === 1 || d === cols).toBe(true);
          }
        }
      }
    expect(findTiling({ rows: 2, cols: 2, removed: [true, true, true, true] }).tiling).toEqual([]);
  });
});

describe('the MU puzzle', () => {
  it('applies the four rules', () => {
    expect(muMoves('MI').map((m) => m.result)).toEqual(['MIU', 'MII']);
    expect(muMoves('MIIII').map((m) => `${m.rule}:${m.result}`)).toEqual(['I:MIIIIU', 'II:MIIIIIIII', 'III:MUI', 'III:MIU']);
    expect(muMoves('MUUU').map((m) => `${m.rule}:${m.result}`)).toEqual(['II:MUUUUUU', 'IV:MU', 'IV:MU']);
    expect(muMoves('M' + 'I'.repeat(MU_MAX_LENGTH - 1)).some((m) => m.rule === 'II')).toBe(false);
  });

  it('the number of I’s is never a multiple of 3, and MU is never reached', () => {
    for (const L of [4, 8, 12, 14]) {
      const s = searchMu(L);
      expect(s.byResidue[0]).toBe(0);
      expect(s.foundMU).toBe(false);
      expect(s.reached).toBe(s.byResidue[1] + s.byResidue[2]);
    }
    expect(searchMu(1).maxLength).toBe(2);
    expect(countI(MU_START)).toBe(1);
  });
});

describe('monovariants', () => {
  it('every swap of an inverted neighbouring pair removes exactly one inversion', () => {
    let a = [5, 3, 8, 1, 9, 2, 7];
    let steps = 0;
    const start = inversionCount(a);
    while (inversionCount(a) > 0) {
      const i = a.findIndex((x, k) => k + 1 < a.length && x > a[k + 1]);
      const next = swapIfInverted(a, i);
      expect(inversionCount(next)).toBe(inversionCount(a) - 1);
      a = next;
      steps++;
    }
    expect(steps).toBe(start);
    expect(swapIfInverted([1, 2], 0)).toEqual([1, 2]);
  });

  it('moving an unhappy member always lowers the same-side rivalries, until nobody is unhappy', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const n = 6 + (seed % 10);
      const edges = rivalryGraph(n, seed);
      const deg = new Array(n).fill(0);
      for (const [a, b] of edges) {
        deg[a]++;
        deg[b]++;
      }
      expect(Math.max(...deg)).toBeLessThanOrEqual(3);
      let side = new Array(n).fill(0);
      let moves = 0;
      for (let u = unhappy(side, edges); u.length; u = unhappy(side, edges)) {
        const before = sameSidePairs(side, edges);
        side = moveAcross(side, u[u.length - 1]);
        expect(sameSidePairs(side, edges)).toBeLessThan(before);
        moves++;
      }
      expect(moves).toBeLessThanOrEqual(edges.length);
      for (let v = 0; v < n; v++) expect(rivalsOnSide(v, side, edges)).toBeLessThanOrEqual(1);
    }
  });
});
