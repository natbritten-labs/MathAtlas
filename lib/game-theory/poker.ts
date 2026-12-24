/**
 * Two small poker games solved in the browser. Kuhn poker has three cards and one bet; Leduc hold'em has six
 * cards, two rounds and a shared card. Both are played for chips.
 *
 * Betting is public, so the solver walks the public tree once per iteration and carries one number for each
 * card a player might hold. Suits never matter in either game, so hands are ranks, with the number of ways
 * each deal can happen as its weight.
 */
import { end, move, type Behaviour, type Tree } from './tree';

export interface PokerRules {
  name: string;
  ranks: readonly string[];
  /** Cards of each rank in the deck. */
  copies: number;
  /** The size of a bet or raise in each round. */
  bets: readonly number[];
  /** How many bets and raises a round allows. */
  mostBets: number;
}

export const KUHN: PokerRules = { name: 'Kuhn poker', ranks: ['J', 'Q', 'K'], copies: 1, bets: [1], mostBets: 1 };
export const LEDUC: PokerRules = { name: 'Leduc hold’em', ranks: ['J', 'Q', 'K'], copies: 2, bets: [2, 4], mostBets: 2 };

export type Action = 'check' | 'bet' | 'fold' | 'call' | 'raise';

export type PublicNode =
  | { kind: 'fold'; loser: 0 | 1; chips: readonly [number, number] }
  | { kind: 'showdown'; board: number | null; chips: readonly [number, number] }
  | { kind: 'deal'; to: PublicNode[] }
  | { kind: 'act'; id: number; player: 0 | 1; board: number | null; history: string; chips: readonly [number, number]; actions: Action[]; to: PublicNode[] };

export type ActNode = Extract<PublicNode, { kind: 'act' }>;

/** The public tree, and its decision points in order. History letters: k check, b bet, r raise, c call, f fold, / next card. */
export function publicTree(rules: PokerRules): { root: PublicNode; nodes: ActNode[] } {
  const nodes: ActNode[] = [];
  const build = (round: number, board: number | null, player: 0 | 1, chips: readonly [number, number], bets: number, checked: boolean, history: string): PublicNode => {
    const other = (1 - player) as 0 | 1;
    const facing = chips[other] > chips[player];
    const close = (after: string, now: readonly [number, number]): PublicNode => {
      if (round + 1 >= rules.bets.length) return { kind: 'showdown', board, chips: now };
      return { kind: 'deal', to: rules.ranks.map((_, card) => build(round + 1, card, 0, now, 0, false, `${after}/`)) };
    };
    const put = (total: number): [number, number] => (player === 0 ? [total, chips[1]] : [chips[0], total]);
    const node: ActNode = { kind: 'act', id: nodes.length, player, board, history, chips, actions: [], to: [] };
    nodes.push(node);
    const add = (a: Action, to: PublicNode) => { node.actions.push(a); node.to.push(to); };
    if (facing) {
      add('fold', { kind: 'fold', loser: player, chips });
      add('call', close(`${history}c`, put(chips[other])));
      if (bets < rules.mostBets) add('raise', build(round, board, other, put(chips[other] + rules.bets[round]), bets + 1, false, `${history}r`));
    } else {
      add('check', checked ? close(`${history}k`, chips) : build(round, board, other, chips, 0, true, `${history}k`));
      add('bet', build(round, board, other, put(chips[player] + rules.bets[round]), 1, false, `${history}b`));
    }
    return node;
  };
  const root = build(0, null, 0, [1, 1], 0, false, '');
  return { root, nodes };
}

/** Which rank wins: 1 if the first beats the second, −1 if it loses, 0 for a split. Matching the board beats everything. */
export function showdown(first: number, second: number, board: number | null): number {
  if (first === second) return 0;
  if (first === board) return 1;
  if (second === board) return -1;
  return Math.sign(first - second);
}

/** Chance of a deal: a private card each, and then a board card when `board` is given. */
export function dealChance(rules: PokerRules, first: number, second: number, board: number | null = null): number {
  const size = rules.ranks.length * rules.copies;
  const two = (rules.copies * (rules.copies - (first === second ? 1 : 0))) / (size * (size - 1));
  if (board === null) return two;
  return (two * Math.max(0, rules.copies - (first === board ? 1 : 0) - (second === board ? 1 : 0))) / (size - 2);
}

/** A strategy: for each public decision point and each rank, the chance of each action. Indexed [id][rank][action]. */
export type Policy = number[][][];

export const uniformPolicy = (rules: PokerRules): Policy => publicTree(rules).nodes.map((n) => rules.ranks.map(() => n.actions.map(() => 1 / n.actions.length)));

/** What each rank of `player` wins at an end, summed over the other's hands weighted by their reach and the deal. */
function endValues(rules: PokerRules, node: Extract<PublicNode, { kind: 'fold' | 'showdown' }>, board: number | null, player: 0 | 1, reach: readonly number[], weight: (mine: number, theirs: number, board: number | null) => number): number[] {
  return rules.ranks.map((_, mine) => {
    let sum = 0;
    for (let theirs = 0; theirs < reach.length; theirs++) {
      const w = weight(mine, theirs, board) * reach[theirs];
      if (w === 0) continue;
      sum += w * (node.kind === 'fold'
        ? node.loser === player ? -node.chips[player] : node.chips[1 - player]
        : showdown(mine, theirs, board) * node.chips[player]);
    }
    return sum;
  });
}

function weights(rules: PokerRules) {
  const n = rules.ranks.length;
  const flat: number[] = [];
  for (let b = -1; b < n; b++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) flat.push(dealChance(rules, i, j, b < 0 ? null : b));
  return (mine: number, theirs: number, board: number | null) => flat[((board ?? -1) + 1) * n * n + mine * n + theirs];
}

/** The value of the first player's side when both follow these strategies. */
export function policyValue(rules: PokerRules, policy: Policy): number {
  const weight = weights(rules);
  const { root } = publicTree(rules);
  const walk = (n: PublicNode, board: number | null, mine: number[], theirs: number[]): number => {
    if (n.kind === 'fold' || n.kind === 'showdown') return endValues(rules, n, board, 0, theirs, weight).reduce((s, v, i) => s + v * mine[i], 0);
    if (n.kind === 'deal') return n.to.reduce((s, t, card) => s + walk(t, card, mine, theirs), 0);
    return n.to.reduce((s, t, a) => {
      const step = (r: number[]) => r.map((v, k) => v * policy[n.id][k][a]);
      return s + (n.player === 0 ? walk(t, board, step(mine), theirs) : walk(t, board, mine, step(theirs)));
    }, 0);
  };
  const ones = rules.ranks.map(() => 1);
  return walk(root, null, ones, ones);
}

/** The most `player` can win, on average, from someone known to follow `policy`; and how. */
export function exploit(rules: PokerRules, policy: Policy, player: 0 | 1): { value: number; reply: Policy } {
  const weight = weights(rules);
  const { root } = publicTree(rules);
  const reply = policy.map((n) => n.map((r) => [...r]));
  const walk = (n: PublicNode, board: number | null, theirs: number[]): number[] => {
    if (n.kind === 'fold' || n.kind === 'showdown') return endValues(rules, n, board, player, theirs, weight);
    if (n.kind === 'deal') return n.to.map((t, card) => walk(t, card, theirs)).reduce((s, v) => s.map((x, i) => x + v[i]));
    if (n.player !== player) return n.to.map((t, a) => walk(t, board, theirs.map((v, k) => v * policy[n.id][k][a]))).reduce((s, v) => s.map((x, i) => x + v[i]));
    const below = n.to.map((t) => walk(t, board, theirs));
    return rules.ranks.map((_, k) => {
      const each = below.map((v) => v[k]);
      const top = Math.max(...each);
      const pick = each.indexOf(top);
      reply[n.id][k] = each.map((__, a) => (a === pick ? 1 : 0));
      return top;
    });
  };
  return { value: walk(root, null, rules.ranks.map(() => 1)).reduce((a, b) => a + b, 0), reply };
}

/** Average chips a hand that a perfect opponent wins from this strategy, over both seats. Zero only at equilibrium. */
export function exploitability(rules: PokerRules, policy: Policy): number {
  return Math.max(0, (exploit(rules, policy, 0).value + exploit(rules, policy, 1).value) / 2);
}

export type Method = 'plain' | 'plus';

/**
 * Counterfactual regret minimisation (Zinkevich and others, 2007). After each pass every decision keeps a
 * running total of how much better each action would have been, and plays actions in proportion to the
 * positive totals. The average of the strategies used approaches an equilibrium. The `plus` version
 * (Tammelin, 2014) never lets a total fall below zero, updates one player at a time and weights later
 * passes more.
 */
export class RegretSolver {
  readonly nodes: ActNode[];
  iterations = 0;
  private readonly root: PublicNode;
  private readonly weight: ReturnType<typeof weights>;
  private readonly regret: number[][][];
  private readonly sum: number[][][];

  constructor(readonly rules: PokerRules, readonly method: Method) {
    const tree = publicTree(rules);
    this.root = tree.root;
    this.nodes = tree.nodes;
    this.weight = weights(rules);
    const blank = () => tree.nodes.map((n) => rules.ranks.map(() => n.actions.map(() => 0)));
    this.regret = blank();
    this.sum = blank();
  }

  current(id: number): number[][] {
    return this.regret[id].map((r) => {
      let up = 0;
      for (const v of r) if (v > 0) up += v;
      return r.map((v) => (up > 0 ? Math.max(0, v) / up : 1 / r.length));
    });
  }

  private pass(n: PublicNode, board: number | null, player: 0 | 1, mine: number[], theirs: number[], now: Policy): number[] {
    if (n.kind === 'fold' || n.kind === 'showdown') return endValues(this.rules, n, board, player, theirs, this.weight);
    const total = mine.map(() => 0);
    if (n.kind === 'deal') {
      n.to.forEach((t, card) => this.pass(t, card, player, mine, theirs, now).forEach((v, k) => { total[k] += v; }));
      return total;
    }
    const p = now[n.id];
    if (n.player !== player) {
      n.to.forEach((t, a) => this.pass(t, board, player, mine, theirs.map((v, k) => v * p[k][a]), now).forEach((v, k) => { total[k] += v; }));
      return total;
    }
    const below = n.to.map((t, a) => this.pass(t, board, player, mine.map((v, k) => v * p[k][a]), theirs, now));
    below.forEach((v, a) => v.forEach((x, k) => { total[k] += p[k][a] * x; }));
    const late = this.method === 'plus' ? this.iterations : 1;
    for (let k = 0; k < total.length; k++) {
      for (let a = 0; a < below.length; a++) {
        const r = this.regret[n.id][k][a] + below[a][k] - total[k];
        this.regret[n.id][k][a] = this.method === 'plus' ? Math.max(0, r) : r;
        this.sum[n.id][k][a] += late * mine[k] * p[k][a];
      }
    }
    return total;
  }

  run(times: number): void {
    const ones = this.rules.ranks.map(() => 1);
    for (let t = 0; t < times; t++) {
      this.iterations++;
      let now = this.nodes.map((n) => this.current(n.id));
      this.pass(this.root, null, 0, ones, ones, now);
      if (this.method === 'plus') now = this.nodes.map((n) => this.current(n.id));
      this.pass(this.root, null, 1, ones, ones, now);
    }
  }

  average(): Policy {
    return this.sum.map((n) => n.map((r) => {
      const s = r.reduce((a, b) => a + b, 0);
      return r.map((v) => (s > 0 ? v / s : 1 / r.length));
    }));
  }

  /** What the solver would play on the last pass, which need not settle down. */
  latest(): Policy {
    return this.nodes.map((n) => this.current(n.id));
  }
}

/** Kuhn's family of equilibria: any bluffing rate from 0 to 1/3 for the first player's jack. */
export function kuhnEquilibrium(bluff: number): Policy {
  const { nodes } = publicTree(KUHN);
  // Chance of the braver action (bet, or call) with J, Q and K at each point.
  const brave: Record<string, readonly [number, number, number]> = {
    '': [bluff, 0, 3 * bluff],
    k: [1 / 3, 0, 1],
    b: [0, 1 / 3, 1],
    kb: [0, bluff + 1 / 3, 1],
  };
  return nodes.map((n) => brave[n.history].map((p) => [1 - p, p]));
}

export const KUHN_VALUE = -1 / 18;

/** Kuhn poker as an ordinary game tree with information sets, to check the fast solver against the general one. */
export function kuhnTree(): Tree {
  const { root } = publicTree(KUHN);
  const build = (n: PublicNode, cards: readonly [number, number]): Tree => {
    if (n.kind === 'fold') return n.loser === 0 ? end(-n.chips[0], n.chips[0]) : end(n.chips[1], -n.chips[1]);
    if (n.kind === 'showdown') { const v = showdown(cards[0], cards[1], n.board) * n.chips[0]; return end(v, -v); }
    if (n.kind === 'deal') throw new Error('Kuhn poker has one round');
    return move(n.player, `${n.history}:${cards[n.player]}`, Object.fromEntries(n.actions.map((a, i) => [a, build(n.to[i], cards)])));
  };
  const deals = [0, 1, 2].flatMap((i) => [0, 1, 2].filter((j) => j !== i).map((j) => [i, j] as const));
  return { kind: 'chance', moves: deals.map((d) => ({ p: 1 / 6, name: `${KUHN.ranks[d[0]]}${KUHN.ranks[d[1]]}`, to: build(root, d) })) };
}

export function asBehaviour(policy: Policy): Behaviour {
  const out: Record<string, number[]> = {};
  publicTree(KUHN).nodes.forEach((n) => policy[n.id].forEach((p, card) => { out[`${n.history}:${card}`] = p; }));
  return out;
}
