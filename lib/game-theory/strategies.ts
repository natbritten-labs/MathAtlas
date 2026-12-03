/**
 * Iterated Prisoner's Dilemma strategies and tournament engine
 */

type Move = 'C' | 'D'; // Cooperate or Defect

interface Strategy {
  name: string;
  description: string;
  color: string; // hex color
  /** Given history of (my moves, opponent moves), return next move */
  play: (myHistory: Move[], opponentHistory: Move[]) => Move;
}

interface MatchResult {
  strategy1: string;
  strategy2: string;
  score1: number;
  score2: number;
  history1: Move[];
  history2: Move[];
}

export interface TournamentResult {
  standings: { name: string; totalScore: number; color: string }[];
  matches: MatchResult[];
}

/** Standard Prisoner's Dilemma payoffs */
const PAYOFFS: Record<string, Record<string, number>> = {
  C: { C: 3, D: 0 },
  D: { C: 5, D: 1 },
};

function getPayoff(myMove: Move, opponentMove: Move): number {
  return PAYOFFS[myMove][opponentMove];
}

/**
 * Built-in strategies
 */
export const STRATEGIES: Strategy[] = [
  {
    name: 'Tit-for-Tat',
    description: 'Cooperate first, then copy opponent\'s last move.',
    color: '#3b82f6',
    play: (_my, opp) => opp.length === 0 ? 'C' : opp[opp.length - 1],
  },
  {
    name: 'Always Cooperate',
    description: 'Always cooperate, no matter what.',
    color: '#22c55e',
    play: () => 'C',
  },
  {
    name: 'Always Defect',
    description: 'Always defect, no matter what.',
    color: '#ef4444',
    play: () => 'D',
  },
  {
    name: 'Grim Trigger',
    description: 'Cooperate until opponent defects, then defect forever.',
    color: '#8b5cf6',
    play: (_my, opp) => opp.includes('D') ? 'D' : 'C',
  },
  {
    name: 'Pavlov',
    description: 'Cooperate if both played same last round, defect otherwise. Start with C.',
    color: '#f59e0b',
    play: (my, opp) => {
      if (my.length === 0) return 'C';
      return my[my.length - 1] === opp[opp.length - 1] ? 'C' : 'D';
    },
  },
  {
    name: 'Suspicious Tit-for-Tat',
    description: 'Like Tit-for-Tat but starts with defection.',
    color: '#f97316',
    play: (_my, opp) => opp.length === 0 ? 'D' : opp[opp.length - 1],
  },
  {
    name: 'Random',
    description: 'Cooperate or defect with equal probability.',
    color: '#6b7280',
    play: () => Math.random() < 0.5 ? 'C' : 'D',
  },
  {
    name: 'Tit-for-Two-Tats',
    description: 'Defect only if opponent defected the last two rounds.',
    color: '#06b6d4',
    play: (_my, opp) => {
      if (opp.length < 2) return 'C';
      return opp[opp.length - 1] === 'D' && opp[opp.length - 2] === 'D' ? 'D' : 'C';
    },
  },
];

/**
 * Run a single match between two strategies for a given number of rounds.
 */
function runMatch(s1: Strategy, s2: Strategy, rounds: number): MatchResult {
  const history1: Move[] = [];
  const history2: Move[] = [];
  let score1 = 0;
  let score2 = 0;

  for (let i = 0; i < rounds; i++) {
    const move1 = s1.play([...history1], [...history2]);
    const move2 = s2.play([...history2], [...history1]);
    history1.push(move1);
    history2.push(move2);
    score1 += getPayoff(move1, move2);
    score2 += getPayoff(move2, move1);
  }

  return {
    strategy1: s1.name,
    strategy2: s2.name,
    score1,
    score2,
    history1,
    history2,
  };
}

/**
 * Run a round-robin tournament between all strategies.
 */
export function runTournament(
  strategies: Strategy[],
  rounds: number = 200
): TournamentResult {
  const scores = new Map<string, number>();
  const matches: MatchResult[] = [];

  for (const s of strategies) {
    scores.set(s.name, 0);
  }

  for (let i = 0; i < strategies.length; i++) {
    for (let j = i + 1; j < strategies.length; j++) {
      const result = runMatch(strategies[i], strategies[j], rounds);
      matches.push(result);
      scores.set(result.strategy1, (scores.get(result.strategy1) || 0) + result.score1);
      scores.set(result.strategy2, (scores.get(result.strategy2) || 0) + result.score2);
    }
  }

  const standings = strategies
    .map(s => ({
      name: s.name,
      totalScore: scores.get(s.name) || 0,
      color: s.color,
    }))
    .sort((a, b) => b.totalScore - a.totalScore);

  return { standings, matches };
}
