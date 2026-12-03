import { pairwiseMatrix, type Profile } from './profiles';

/**
 * Voting rules: ways of turning a profile of rankings into a single winner.
 * Every rule breaks exact ties in favour of the lower-numbered candidate
 * (A before B), so each one is a deterministic function of the ballots.
 *
 * - Plurality: most first-choice votes wins.
 * - Two-round runoff: the top two by first choices meet head to head.
 * - Instant runoff (ranked choice): repeatedly eliminate the candidate with
 *   the fewest first choices, transferring those ballots to their next
 *   choice, until someone has a majority.
 * - Borda count (1770): m − 1 points for first place, m − 2 for second, …
 * - Condorcet (Copeland): the candidate with the most head-to-head wins;
 *   it always elects the Condorcet winner when there is one, and falls back
 *   on Borda scores to separate candidates in a cycle.
 *
 * Approval voting needs approval ballots rather than rankings; see
 * `approvalWinner`.
 */

export type RankedRuleId = 'plurality' | 'runoff' | 'irv' | 'borda' | 'condorcet';
export type RuleId = RankedRuleId | 'approval';

export const RULE_NAMES: Record<RuleId, string> = {
  plurality: 'Plurality',
  runoff: 'Two-round runoff',
  irv: 'Instant runoff',
  borda: 'Borda count',
  approval: 'Approval',
  condorcet: 'Condorcet (Copeland)',
};

/** Index of the largest value, ties to the lowest index. */
function argMax(values: ArrayLike<number>, allowed?: (i: number) => boolean): number {
  let best = -1;
  for (let i = 0; i < values.length; i++) {
    if (allowed && !allowed(i)) continue;
    if (best < 0 || values[i] > values[best] + 1e-9) best = i;
  }
  return best;
}

/** First-choice votes among the candidates still `alive`. */
export function firstChoices(p: Profile, alive: readonly boolean[] = new Array<boolean>(p.m).fill(true)): number[] {
  const t = new Array<number>(p.m).fill(0);
  p.ballots.forEach((r, k) => {
    const w = p.counts[k];
    if (!w) return;
    for (const c of r) {
      if (alive[c]) {
        t[c] += w;
        return;
      }
    }
  });
  return t;
}

export function pluralityWinner(p: Profile): number {
  return argMax(firstChoices(p));
}

/** Head-to-head winner between a and b, ties to the lower index. */
function headToHead(M: number[][], a: number, b: number): number {
  if (M[a][b] > M[b][a] + 1e-9) return a;
  if (M[b][a] > M[a][b] + 1e-9) return b;
  return Math.min(a, b);
}

/** The two leaders on first choices (ties to the lower index). */
export function runoffFinalists(p: Profile): [number, number] {
  const t = firstChoices(p);
  const first = argMax(t);
  const second = argMax(t, (i) => i !== first);
  return [first, second];
}

export function runoffWinner(p: Profile): number {
  if (p.m === 1) return 0;
  const [a, b] = runoffFinalists(p);
  return headToHead(pairwiseMatrix(p), a, b);
}

export interface IrvRound {
  tallies: number[];
  /** candidate eliminated after this round, or −1 in the final round */
  eliminated: number;
}

/**
 * Instant runoff round by round. Stops when a candidate holds a strict
 * majority of the ballots still counting; the weakest candidate is
 * eliminated, ties eliminating the higher-numbered one.
 */
export function irvRounds(p: Profile): { rounds: IrvRound[]; winner: number } {
  const alive = new Array<boolean>(p.m).fill(true);
  const rounds: IrvRound[] = [];
  for (;;) {
    const tallies = firstChoices(p, alive);
    const live = tallies.reduce((s, v, i) => (alive[i] ? s + v : s), 0);
    const leader = argMax(tallies, (i) => alive[i]);
    const remaining = alive.filter(Boolean).length;
    if (remaining === 1 || tallies[leader] > live / 2 + 1e-9) {
      rounds.push({ tallies, eliminated: -1 });
      return { rounds, winner: leader };
    }
    let worst = -1;
    for (let i = 0; i < p.m; i++) if (alive[i] && (worst < 0 || tallies[i] <= tallies[worst] + 1e-9)) worst = i;
    rounds.push({ tallies, eliminated: worst });
    alive[worst] = false;
  }
}

function irvWinner(p: Profile): number {
  return irvRounds(p).winner;
}

export function bordaScores(p: Profile): number[] {
  const s = new Array<number>(p.m).fill(0);
  p.ballots.forEach((r, k) => {
    const w = p.counts[k];
    if (w) r.forEach((c, i) => (s[c] += w * (r.length - 1 - i)));
  });
  return s;
}

export function bordaWinner(p: Profile): number {
  return argMax(bordaScores(p));
}

/** Copeland score: one point per head-to-head win, half per tie. */
export function copelandScores(M: number[][]): number[] {
  return M.map((row, a) => row.reduce((s, _, b) => (b === a ? s : s + (M[a][b] > M[b][a] + 1e-9 ? 1 : Math.abs(M[a][b] - M[b][a]) <= 1e-9 ? 0.5 : 0)), 0));
}

export function condorcetRuleWinner(p: Profile): number {
  const M = pairwiseMatrix(p);
  const cope = copelandScores(M);
  const borda = bordaScores(p);
  const top = Math.max(...cope);
  return argMax(borda, (i) => cope[i] === top);
}

export const RANKED_RULES: Record<RankedRuleId, (p: Profile) => number> = {
  plurality: pluralityWinner,
  runoff: runoffWinner,
  irv: irvWinner,
  borda: bordaWinner,
  condorcet: condorcetRuleWinner,
};

/** Approval winner from per-candidate approval totals. */
export function approvalWinner(approvals: ArrayLike<number>): number {
  return argMax(approvals);
}
