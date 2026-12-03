import { describe, expect, it } from 'vitest';
import { COLS, Connect4, DRAW, ROWS, winningLine } from '@/lib/rl/connect4';
import { MCTS, mctsMove } from '@/lib/rl/mcts';

const fromMoves = (ms: number[]) => {
  const g = new Connect4();
  for (const m of ms) g.play(m);
  return g;
};

describe('Connect Four rules', () => {
  it('detects a vertical win', () => {
    const g = fromMoves([0, 1, 0, 1, 0, 1, 0]);
    expect(g.outcome).toBe(1);
    expect(winningLine(g)).toEqual([[0, 0], [0, 1], [0, 2], [0, 3]]);
  });

  it('detects a horizontal win', () => {
    const g = fromMoves([0, 0, 1, 1, 2, 2, 3]);
    expect(g.outcome).toBe(1);
  });

  it('detects both diagonals', () => {
    // Rising diagonal for player 1: (0,0) (1,1) (2,2) (3,3).
    const up = fromMoves([0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3]);
    expect(up.outcome).toBe(1);
    expect(winningLine(up)).toEqual([[0, 0], [1, 1], [2, 2], [3, 3]]);
    // Falling diagonal for player 1: (3,0) (2,1) (1,2) (0,3).
    const down = fromMoves([3, 2, 2, 1, 1, 0, 1, 0, 0, 6, 0]);
    expect(down.outcome).toBe(1);
  });

  it('does not count three in a row, or four across a gap', () => {
    const g = fromMoves([0, 6, 1, 6, 2, 5, 4]);
    expect(g.outcome).toBe(0);
  });

  it('detects a draw on a full board with no four', () => {
    // Fill columns in pairs so that no four lines up: the pattern 0 1 0 1 ... by column order.
    const order = [0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 2, 3, 2, 3, 2, 3, 3, 2, 3, 2, 3, 2, 4, 5, 4, 5, 4, 5, 5, 4, 5, 4, 5, 4, 6, 6, 6, 6, 6, 6];
    const g = new Connect4();
    for (const m of order) {
      expect(g.outcome).toBe(0);
      g.play(m);
    }
    expect(g.moves).toBe(COLS * ROWS);
    expect(g.outcome).toBe(DRAW);
    expect(g.legalMoves()).toEqual([]);
  });

  it('enforces legality: full columns and finished games', () => {
    const g = fromMoves([2, 2, 2, 2, 2, 2]);
    expect(g.isLegal(2)).toBe(false);
    expect(g.legalMoves()).toEqual([0, 1, 3, 4, 5, 6]);
    expect(() => g.play(2)).toThrow();
    expect(() => g.play(7)).toThrow();
    const won = fromMoves([0, 1, 0, 1, 0, 1, 0]);
    expect(won.legalMoves()).toEqual([]);
    expect(() => won.play(3)).toThrow();
  });

  it('alternates players and clones independently', () => {
    const g = fromMoves([3]);
    expect(g.toMove).toBe(2);
    const h = g.clone();
    h.play(3);
    expect(g.get(3, 1)).toBe(0);
    expect(h.get(3, 1)).toBe(2);
  });
});

describe('Monte Carlo tree search', () => {
  it('takes an immediate win with 200 simulations', () => {
    for (let seed = 1; seed <= 10; seed++) {
      expect(mctsMove(fromMoves([0, 1, 0, 1, 0, 1]), 200, { c: Math.SQRT2, seed })).toBe(0);
    }
  });

  it('blocks an immediate loss with 500 simulations', () => {
    for (let seed = 1; seed <= 10; seed++) {
      // Player 1 has three along the bottom (columns 0–2); player 2 must take column 3.
      expect(mctsMove(fromMoves([0, 6, 1, 6, 2]), 500, { c: Math.SQRT2, seed })).toBe(3);
    }
  });

  it('is deterministic for a seed and opens in the centre with a large budget', () => {
    const a = new MCTS(new Connect4(), { c: Math.SQRT2, seed: 7 });
    const b = new MCTS(new Connect4(), { c: Math.SQRT2, seed: 7 });
    a.run(3000);
    b.run(3000);
    expect(a.rootStats()).toEqual(b.rootStats());
    const big = new MCTS(new Connect4(), { c: Math.SQRT2, seed: 1 });
    big.run(20000);
    expect(big.bestMove()).toBe(3);
  });

  it('keeps consistent statistics: root visits equal simulations, children sum to the parent', () => {
    const s = new MCTS(fromMoves([3, 3, 2]), { c: 1, seed: 2 });
    s.run(2000);
    expect(s.simulations).toBe(2000);
    expect(s.root.visits).toBe(2000);
    const check = (n: typeof s.root) => {
      if (!n.children.length) return;
      const sum = n.children.reduce((t, c) => t + c.visits, 0);
      // Every visit to a node except the one that created it passes to a child (terminal nodes keep theirs).
      if (n.terminal === 0 && n.untried.length === 0) expect(sum).toBe(n.visits - (n === s.root ? 0 : 1));
      for (const c of n.children) {
        expect(c.wins).toBeLessThanOrEqual(c.visits);
        check(c);
      }
    };
    check(s.root);
    const pv = s.principalVariation();
    expect(pv.length).toBeGreaterThan(1);
    expect(s.maxDepth).toBeGreaterThanOrEqual(pv.length);
  });

  it('more search wins: 2,000 simulations beat 100 in most games', () => {
    let strong = 0;
    for (let game = 0; game < 6; game++) {
      const g = new Connect4();
      const strongFirst = game % 2 === 0;
      while (!g.outcome) {
        const strongTurn = (g.toMove === 1) === strongFirst;
        g.play(mctsMove(g, strongTurn ? 2000 : 100, { c: Math.SQRT2, seed: game * 97 + g.moves }));
      }
      if (g.outcome !== DRAW && (g.outcome === 1) === strongFirst) strong++;
    }
    expect(strong).toBeGreaterThanOrEqual(5);
  });
});
