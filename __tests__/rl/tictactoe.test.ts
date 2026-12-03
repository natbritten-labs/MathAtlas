import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/rl/random';
import {
  SELF_PLAY_BUDGET,
  SELF_PLAY_DEFAULTS,
  TicTacToeAgent,
  decode,
  emptyBoard,
  encode,
  evaluateAgent,
  minimaxMoveValues,
  minimaxValue,
  reachablePositions,
  winnerOf,
} from '@/lib/rl/tictactoe';

describe('noughts and crosses', () => {
  it('has 5,478 positions reachable by legal play', () => {
    expect(reachablePositions().size).toBe(5478);
  });

  it('encodes and decodes boards', () => {
    const b = [1, 0, 2, 0, 1, 0, 0, 2, 1];
    expect(decode(encode(b))).toEqual(b);
    expect(winnerOf(b)).toBe(1);
  });

  it('is a draw with perfect play', () => {
    expect(minimaxValue(emptyBoard())).toBe(0);
    // Every first move draws too.
    for (const v of minimaxMoveValues(emptyBoard()).values()) expect(v).toBe(0);
  });

  it('knows that an edge reply to a corner opening loses', () => {
    // X in the top-left corner; O on the top edge loses, O in the centre draws.
    const b = [1, 0, 0, 0, 0, 0, 0, 0, 0];
    const vals = minimaxMoveValues(b);
    expect(vals.get(1)).toBe(-1);
    expect(vals.get(4)).toBe(0);
  });
});

describe('the self-play learner (demo defaults)', () => {
  it(
    'never loses to a perfect player over 100 games after the default training budget',
    () => {
      for (const seed of [1, 2, 3]) {
        const agent = new TicTacToeAgent({ ...SELF_PLAY_DEFAULTS, seed });
        for (let g = 0; g < SELF_PLAY_BUDGET; g++) agent.trainGame();
        const vsPerfect = evaluateAgent(agent, 'perfect', 100, mulberry32(seed + 50));
        expect(vsPerfect.losses).toBe(0);
        const vsRandom = evaluateAgent(agent, 'random', 100, mulberry32(seed + 60));
        expect(vsRandom.losses).toBe(0);
      }
    },
    10000
  );

  it('trained only against a random opponent, it still loses to perfect play', () => {
    let losses = 0;
    for (const seed of [1, 2, 3]) {
      const agent = new TicTacToeAgent({ ...SELF_PLAY_DEFAULTS, mode: 'vs-random', seed });
      for (let g = 0; g < SELF_PLAY_BUDGET; g++) agent.trainGame();
      losses += evaluateAgent(agent, 'perfect', 100, mulberry32(seed + 50)).losses;
    }
    expect(losses).toBeGreaterThan(5);
  });

  it('starts as a beginner: an untrained agent loses often to perfect play', () => {
    const agent = new TicTacToeAgent({ ...SELF_PLAY_DEFAULTS, seed: 4 });
    expect(evaluateAgent(agent, 'perfect', 100, mulberry32(9)).losses).toBeGreaterThan(40);
  });
});
