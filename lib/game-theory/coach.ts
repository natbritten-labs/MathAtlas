/** A hand of small poker against a published strategy, with what each choice was worth. */
import type { Rng } from '@/lib/codes/random';
import { dealChance, publicTree, showdown, type ActNode, type Action, type Policy, type PokerRules, type PublicNode } from './poker';

/**
 * What each action is worth to `player` holding `rank` at a decision point, in chips won or lost over the whole
 * hand, if they play as well as possible afterwards against somebody who follows `policy`. It uses only what the
 * player can know: their card, the shared card, the betting and the published strategy.
 */
export function worths(rules: PokerRules, policy: Policy, node: ActNode, rank: number): number[] {
  const { root } = publicTree(rules);
  const player = node.player;
  const ranks = rules.ranks.map((_, k) => k);
  // How likely the other player is to have come this way with each card.
  const trace = (n: PublicNode, reach: number[]): number[] | null => {
    if (n.kind === 'fold' || n.kind === 'showdown') return null;
    if (n.kind === 'deal') { for (const t of n.to) { const found = trace(t, reach); if (found) return found; } return null; }
    if (n.id === node.id) return reach;
    for (let a = 0; a < n.to.length; a++) {
      const found = trace(n.to[a], n.player === player ? reach : reach.map((v, k) => v * policy[n.id][k][a]));
      if (found) return found;
    }
    return null;
  };
  const reach = trace(root, ranks.map(() => 1))!;
  const weight = (theirs: number, board: number | null) => dealChance(rules, rank, theirs, board);
  const value = (n: PublicNode, board: number | null, r: number[]): number => {
    if (n.kind === 'fold') return ranks.reduce((s, k) => s + weight(k, board) * r[k] * (n.loser === player ? -n.chips[player] : n.chips[1 - player]), 0);
    if (n.kind === 'showdown') return ranks.reduce((s, k) => s + weight(k, n.board) * r[k] * showdown(rank, k, n.board) * n.chips[player], 0);
    if (n.kind === 'deal') return n.to.reduce((s, t, card) => s + value(t, card, r), 0);
    if (n.player === player) return Math.max(...n.to.map((t) => value(t, board, r)));
    return n.to.reduce((s, t, a) => s + value(t, board, r.map((v, k) => v * policy[n.id][k][a])), 0);
  };
  const total = ranks.reduce((s, k) => s + weight(k, node.board) * reach[k], 0);
  // Somebody following the policy would never be here: nothing can be said about their card, so treat every one as possible.
  if (total <= 1e-12) return worthsFrom(node, ranks.map(() => 1));
  return worthsFrom(node, reach);

  function worthsFrom(n: ActNode, r: number[]): number[] {
    const all = ranks.reduce((s, k) => s + weight(k, n.board) * r[k], 0);
    return n.to.map((t) => value(t, n.board, r) / all);
  }
}

export interface Seat { mine: number; theirs: number; board: number }

/** Shuffle and deal. The shared card is drawn at the same time but stays face down until its round. */
export function deal(rules: PokerRules, rng: Rng): Seat {
  const deck = rules.ranks.flatMap((_, k) => Array.from({ length: rules.copies }, () => k));
  const draw = () => deck.splice(Math.floor(rng() * deck.length), 1)[0];
  return { mine: draw(), theirs: draw(), board: rules.bets.length > 1 ? draw() : -1 };
}

export function pickAction(chances: readonly number[], rng: Rng): number {
  let u = rng();
  for (let a = 0; a < chances.length; a++) { u -= chances[a]; if (u < 0) return a; }
  return chances.lastIndexOf(Math.max(...chances));
}

export interface Step { who: 'you' | 'solver' | 'board'; text: string }
export interface Hand {
  seat: 0 | 1;
  cards: Seat;
  node: PublicNode;
  steps: Step[];
  /** Your decisions so far: what was given up by each, against the best choice available. */
  lost: { action: Action; best: Action; cost: number }[];
  result: number | null;
}

const PAST: Record<Action, string> = { check: 'check', bet: 'bet', fold: 'fold', call: 'call', raise: 'raise' };

/** Play on until it is the reader's turn or the hand is over. */
function advance(rules: PokerRules, policy: Policy, h: Hand, rng: Rng): Hand {
  let { node } = h;
  const steps = [...h.steps];
  for (;;) {
    if (node.kind === 'fold') return { ...h, node, steps, result: node.loser === h.seat ? -node.chips[h.seat] : node.chips[1 - h.seat] };
    if (node.kind === 'showdown') return { ...h, node, steps, result: showdown(h.cards.mine, h.cards.theirs, node.board) * node.chips[h.seat] };
    if (node.kind === 'deal') {
      steps.push({ who: 'board', text: `shared card ${rules.ranks[h.cards.board]}` });
      node = node.to[h.cards.board];
      continue;
    }
    if (node.player === h.seat) return { ...h, node, steps };
    const a = pickAction(policy[node.id][h.cards.theirs], rng);
    steps.push({ who: 'solver', text: `${PAST[node.actions[a]]}s` });
    node = node.to[a];
  }
}

export function startHand(rules: PokerRules, policy: Policy, seat: 0 | 1, rng: Rng): Hand {
  return advance(rules, policy, { seat, cards: deal(rules, rng), node: publicTree(rules).root, steps: [], lost: [], result: null }, rng);
}

export function act(rules: PokerRules, policy: Policy, h: Hand, a: number, rng: Rng): Hand {
  const node = h.node;
  if (node.kind !== 'act' || node.player !== h.seat || h.result !== null) return h;
  const each = worths(rules, policy, node, h.cards.mine);
  const top = Math.max(...each);
  const lost = [...h.lost, { action: node.actions[a], best: node.actions[each.indexOf(top)], cost: Math.max(0, top - each[a]) }];
  return advance(rules, policy, { ...h, lost, node: node.to[a], steps: [...h.steps, { who: 'you', text: node.actions[a] }] }, rng);
}
