/**
 * Gale-Shapley stable matching algorithm with step-by-step tracing
 */

export interface MatchingInstance {
  proposerNames: string[];
  accepterNames: string[];
  /** proposerPrefs[i] = ranked list of accepter indices (most preferred first) */
  proposerPrefs: number[][];
  /** accepterPrefs[i] = ranked list of proposer indices (most preferred first) */
  accepterPrefs: number[][];
}

interface MatchingStep {
  round: number;
  proposer: number;
  proposedTo: number;
  accepted: boolean;
  displaced: number | null; // proposer who got displaced, if any
  currentMatching: Map<number, number>; // proposer → accepter
  description: string;
}

export interface MatchingResult {
  matching: Map<number, number>; // proposer → accepter
  steps: MatchingStep[];
  stable: boolean;
}

/**
 * Run the Gale-Shapley algorithm with step-by-step recording.
 * Proposers propose; accepters accept/reject.
 */
export function galeShapley(instance: MatchingInstance): MatchingResult {
  const n = instance.proposerNames.length;
  const steps: MatchingStep[] = [];

  // Track state
  const proposerMatch: (number | null)[] = Array(n).fill(null);
  const accepterMatch: (number | null)[] = Array(n).fill(null);
  const proposalIndex: number[] = Array(n).fill(0); // next person to propose to

  // Build accepter preference rankings for O(1) comparison
  const accepterRank: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  for (let a = 0; a < n; a++) {
    for (let rank = 0; rank < n; rank++) {
      accepterRank[a][instance.accepterPrefs[a][rank]] = rank;
    }
  }

  let round = 0;
  const freeProposers = new Set(Array.from({ length: n }, (_, i) => i));

  while (freeProposers.size > 0) {
    const p = freeProposers.values().next().value!;
    if (proposalIndex[p] >= n) break; // exhausted all options

    const a = instance.proposerPrefs[p][proposalIndex[p]];
    proposalIndex[p]++;
    round++;

    const currentMatch = new Map<number, number>();
    for (let i = 0; i < n; i++) {
      if (proposerMatch[i] !== null) currentMatch.set(i, proposerMatch[i]!);
    }

    if (accepterMatch[a] === null) {
      // Accepter is free, accept
      proposerMatch[p] = a;
      accepterMatch[a] = p;
      freeProposers.delete(p);

      currentMatch.set(p, a);
      steps.push({
        round,
        proposer: p,
        proposedTo: a,
        accepted: true,
        displaced: null,
        currentMatching: new Map(currentMatch),
        description: `${instance.proposerNames[p]} proposes to ${instance.accepterNames[a]} — accepted (${instance.accepterNames[a]} was free)`,
      });
    } else {
      const currentPartner = accepterMatch[a]!;
      if (accepterRank[a][p] < accepterRank[a][currentPartner]) {
        // Accepter prefers new proposer
        proposerMatch[p] = a;
        proposerMatch[currentPartner] = null;
        accepterMatch[a] = p;
        freeProposers.delete(p);
        freeProposers.add(currentPartner);

        currentMatch.delete(currentPartner);
        currentMatch.set(p, a);
        steps.push({
          round,
          proposer: p,
          proposedTo: a,
          accepted: true,
          displaced: currentPartner,
          currentMatching: new Map(currentMatch),
          description: `${instance.proposerNames[p]} proposes to ${instance.accepterNames[a]} — accepted! ${instance.proposerNames[currentPartner]} is displaced`,
        });
      } else {
        // Rejected
        steps.push({
          round,
          proposer: p,
          proposedTo: a,
          accepted: false,
          displaced: null,
          currentMatching: new Map(currentMatch),
          description: `${instance.proposerNames[p]} proposes to ${instance.accepterNames[a]} — rejected (prefers ${instance.proposerNames[currentPartner]})`,
        });
      }
    }
  }

  const matching = new Map<number, number>();
  for (let i = 0; i < n; i++) {
    if (proposerMatch[i] !== null) matching.set(i, proposerMatch[i]!);
  }

  return { matching, steps, stable: true };
}

/**
 * Generate a random matching instance with given names.
 */
export function randomMatchingInstance(
  proposerNames: string[],
  accepterNames: string[]
): MatchingInstance {
  const n = proposerNames.length;

  const shuffle = (arr: number[]) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  const indices = Array.from({ length: n }, (_, i) => i);

  return {
    proposerNames,
    accepterNames,
    proposerPrefs: Array.from({ length: n }, () => shuffle(indices)),
    accepterPrefs: Array.from({ length: n }, () => shuffle(indices)),
  };
}

export const DEFAULT_PROPOSERS = ['Alice', 'Bob', 'Carol', 'Dave'];
export const DEFAULT_ACCEPTERS = ['Elm St.', 'Oak Ave.', 'Pine Rd.', 'Maple Ln.'];
