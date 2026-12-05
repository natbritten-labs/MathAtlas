import { permutations, type Profile, type Ranking } from './profiles';
import type { Point } from './spatial';

/**
 * Strategic voting. Gibbard (1973) and Satterthwaite (1975) proved that
 * every deterministic voting rule with at least three possible winners is
 * either a dictatorship or sometimes rewards a voter for casting a ballot
 * that misstates their preferences. These functions find such ballots.
 */

export type WinnerRule = (p: Profile) => number;

export interface BallotOutcome {
  ballot: number[];
  winner: number;
  /** the group strictly prefers this winner to the sincere winner */
  better: boolean;
}

/**
 * Every ballot the voters in group `g` (all those casting `p.ballots[g]`)
 * could cast together instead, with the winner each produces, judged by
 * their sincere ranking.
 */
export function groupDeviations(rule: WinnerRule, p: Profile, g: number): { sincere: number; outcomes: BallotOutcome[] } {
  const sincere = rule(p);
  const truth = p.ballots[g];
  const outcomes = permutations(p.m)
    .filter((b) => b.some((c, i) => c !== truth[i]))
    .map((ballot) => {
      const winner = rule({ m: p.m, ballots: p.ballots.map((r, i) => (i === g ? ballot : r)), counts: p.counts });
      return { ballot, winner, better: truth.indexOf(winner) < truth.indexOf(sincere) };
    });
  return { sincere, outcomes };
}

/**
 * Can any single voter in this profile (one ranking per voter) get a
 * result they prefer by voting differently? Returns the first such voter,
 * ballot and resulting winner, or null if the profile is strategy-proof.
 */
export function singleVoterManipulation(rule: WinnerRule, voters: readonly Ranking[]): { voter: number; ballot: number[]; winner: number } | null {
  const m = voters[0].length;
  const counts = new Array<number>(voters.length).fill(1);
  const sincere = rule({ m, ballots: voters, counts });
  const perms = permutations(m);
  for (let v = 0; v < voters.length; v++) {
    const truth = voters[v];
    const rankOfSincere = truth.indexOf(sincere);
    if (rankOfSincere === 0) continue;
    for (const ballot of perms) {
      const winner = rule({ m, ballots: voters.map((r, i) => (i === v ? ballot : r)), counts });
      if (truth.indexOf(winner) < rankOfSincere) return { voter: v, ballot, winner };
    }
  }
  return null;
}

// ——— Strategic plurality voting and Duverger's law ———

/** Each voter's sincere plurality vote: the nearest candidate. */
export function sincereVotes(voters: readonly Point[], candidates: readonly Point[]): number[] {
  return voters.map(([x, y]) => nearest(candidates, x, y, candidates.map((_, i) => i)));
}

function nearest(candidates: readonly Point[], x: number, y: number, among: readonly number[]): number {
  let best = among[0];
  let bd = Infinity;
  for (const i of among) {
    const d = (candidates[i][0] - x) ** 2 + (candidates[i][1] - y) ** 2;
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  return best;
}

export function tallyVotes(votes: readonly number[], m: number): number[] {
  const t = new Array<number>(m).fill(0);
  for (const v of votes) t[v]++;
  return t;
}

/**
 * One round of poll-driven strategic voting: each voter, with probability
 * `rate`, looks at the last poll and switches to whichever of the two
 * front-runners they prefer (a voter whose favourite is a front-runner
 * stays put). Repeated, support drains from third parties.
 */
export function strategicRound(voters: readonly Point[], candidates: readonly Point[], votes: readonly number[], rate: number, rand: () => number): number[] {
  const t = tallyVotes(votes, candidates.length);
  const order = t.map((_, i) => i).sort((a, b) => t[b] - t[a] || a - b);
  const front = order.slice(0, 2);
  return votes.map((v, i) => (rand() < rate ? nearest(candidates, voters[i][0], voters[i][1], front) : v));
}
