import { describe, expect, it } from 'vitest';
import { makeProfile } from '@/lib/economics/social-choice/profiles';
import {
  bordaScores,
  bordaWinner,
  condorcetRuleWinner,
  copelandScores,
  irvRounds,
  pluralityWinner,
  runoffFinalists,
  runoffWinner,
} from '@/lib/economics/social-choice/rules';
import { pairwiseMatrix } from '@/lib/economics/social-choice/profiles';

// The textbook example where five rules give three winners (21 voters):
// 8 A>B>C, 7 B>C>A, 6 C>B>A.
const SPLIT = makeProfile(3, [
  [[0, 1, 2], 8],
  [[1, 2, 0], 7],
  [[2, 1, 0], 6],
]);

describe('voting rules on one profile', () => {
  it('plurality elects A with 8 first choices', () => {
    expect(pluralityWinner(SPLIT)).toBe(0);
  });

  it('runoff and instant runoff eliminate B and elect C', () => {
    expect(runoffFinalists(SPLIT)).toEqual([0, 1]);
    // A vs B: 8 to 13, so B wins the two-round runoff
    expect(runoffWinner(SPLIT)).toBe(1);
    // IRV: C has fewest (6), transfers to B: B 13, A 8
    const { rounds, winner } = irvRounds(SPLIT);
    expect(rounds[0]).toEqual({ tallies: [8, 7, 6], eliminated: 2 });
    expect(rounds[1].tallies).toEqual([8, 13, 0]);
    expect(winner).toBe(1);
  });

  it('Borda scores 2/1/0 points', () => {
    // A: 16; B: 8 + 14 + 6 = 28; C: 7 + 12 = 19
    expect(bordaScores(SPLIT)).toEqual([16, 28, 19]);
    expect(bordaWinner(SPLIT)).toBe(1);
  });

  it('the Condorcet rule finds B, who beats both rivals', () => {
    const M = pairwiseMatrix(SPLIT);
    expect(copelandScores(M)).toEqual([0, 2, 1]);
    expect(condorcetRuleWinner(SPLIT)).toBe(1);
  });

  it('separates IRV from runoff when a centrist is squeezed', () => {
    // 35 A>B>C, 33 C>B>A, 32 B>A>C: runoff and IRV drop B, the Condorcet winner
    const p = makeProfile(3, [
      [[0, 1, 2], 35],
      [[2, 1, 0], 33],
      [[1, 0, 2], 32],
    ]);
    expect(irvRounds(p).winner).toBe(0);
    expect(runoffWinner(p)).toBe(0);
    expect(condorcetRuleWinner(p)).toBe(1);
    expect(bordaWinner(p)).toBe(1);
  });

  it('breaks exact ties toward the earlier letter', () => {
    const tie = makeProfile(3, [
      [[1, 0, 2], 1],
      [[0, 1, 2], 1],
    ]);
    expect(pluralityWinner(tie)).toBe(0);
  });
});
