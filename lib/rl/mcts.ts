/**
 * Monte Carlo tree search with UCT (Kocsis & Szepesvári, 2006) for Connect Four.
 *
 * Each simulation has four phases:
 *  1. selection — from the root, repeatedly pick the child maximising
 *     wᵢ/nᵢ + c √(ln N / nᵢ) until reaching a node with untried moves;
 *  2. expansion — add one child for a random untried move;
 *  3. simulation — play uniformly random moves to the end of the game;
 *  4. backpropagation — add the result to every node on the path, each from
 *     the point of view of the player who made the move into that node
 *     (win 1, draw ½, loss 0).
 *
 * The search is resumable: call `run` repeatedly with small budgets, so a demo
 * can show the tree growing without blocking the page.
 */

import { COLS, Connect4, DRAW, ROWS, type Outcome, type Player } from './connect4';
import { mulberry32, type Rng } from './random';

export interface MCTSNode {
  /** Column played to reach this node (−1 at the root). */
  move: number;
  /** The player who made that move. */
  player: Player;
  parent: MCTSNode | null;
  children: MCTSNode[];
  untried: number[];
  visits: number;
  /** Sum of results from `player`’s point of view. */
  wins: number;
  depth: number;
  /** The game is over at this node. */
  terminal: Outcome;
}

export interface MCTSOptions {
  /** Exploration constant c in UCT; √2 is the textbook value for rewards in [0, 1]. */
  c: number;
  seed?: number;
}

export interface MoveStat {
  move: number;
  visits: number;
  /** Mean result for the player to move at the root, in [0, 1]. */
  value: number;
}

function makeNode(game: Connect4, move: number, player: Player, parent: MCTSNode | null): MCTSNode {
  return {
    move,
    player,
    parent,
    children: [],
    untried: game.legalMoves(),
    visits: 0,
    wins: 0,
    depth: parent ? parent.depth + 1 : 0,
    terminal: game.outcome,
  };
}

export class MCTS {
  readonly root: MCTSNode;
  readonly rootGame: Connect4;
  readonly rng: Rng;
  c: number;
  simulations = 0;
  maxDepth = 0;
  nodes = 1;
  private readonly scratch: Connect4;

  constructor(game: Connect4, opts: MCTSOptions) {
    this.rootGame = game.clone();
    this.scratch = game.clone();
    this.rng = mulberry32(opts.seed ?? 1);
    this.c = opts.c;
    const lastMover: Player = game.toMove === 1 ? 2 : 1;
    this.root = makeNode(game, -1, lastMover, null);
  }

  /** The player to move at the root (the one searching). */
  get player(): Player {
    return this.rootGame.toMove;
  }

  /** Run `count` simulations. */
  run(count: number) {
    for (let i = 0; i < count; i++) this.simulate();
  }

  /** Run simulations for about `budgetMs` milliseconds, stopping at `limit` in total. Returns how many ran. */
  runFor(budgetMs: number, limit = Infinity): number {
    const t0 = performance.now();
    const before = this.simulations;
    while (this.simulations < limit) {
      this.run(Math.min(32, limit - this.simulations));
      if (performance.now() - t0 >= budgetMs) break;
    }
    return this.simulations - before;
  }

  private select(node: MCTSNode): MCTSNode {
    const logN = Math.log(node.visits);
    const c = this.c;
    let best = node.children[0];
    let bestScore = -Infinity;
    for (const ch of node.children) {
      const score = ch.wins / ch.visits + c * Math.sqrt(logN / ch.visits);
      if (score > bestScore) {
        bestScore = score;
        best = ch;
      }
    }
    return best;
  }

  private simulate() {
    const g = this.scratch;
    g.copyFrom(this.rootGame);
    let node = this.root;
    // 1. selection
    while (node.terminal === 0 && node.untried.length === 0 && node.children.length) {
      node = this.select(node);
      g.play(node.move);
    }
    // 2. expansion
    if (node.terminal === 0 && node.untried.length) {
      const k = Math.floor(this.rng() * node.untried.length);
      const move = node.untried[k];
      node.untried[k] = node.untried[node.untried.length - 1];
      node.untried.pop();
      const player = g.toMove;
      g.play(move);
      const child = makeNode(g, move, player, node);
      node.children.push(child);
      this.nodes++;
      node = child;
      if (child.depth > this.maxDepth) this.maxDepth = child.depth;
    }
    // 3. simulation: uniformly random legal moves
    while (g.outcome === 0) {
      // Redraw until the column is open, so every legal move is equally likely.
      let col = Math.floor(this.rng() * COLS);
      while (g.heights[col] >= ROWS) col = Math.floor(this.rng() * COLS);
      g.play(col);
    }
    // 4. backpropagation
    const outcome = g.outcome;
    for (let n: MCTSNode | null = node; n; n = n.parent) {
      n.visits++;
      if (outcome === n.player) n.wins += 1;
      else if (outcome === DRAW) n.wins += 0.5;
    }
    this.simulations++;
  }

  /** Visits and values of the root’s children, by column. */
  rootStats(): MoveStat[] {
    return this.root.children
      .map((ch) => ({ move: ch.move, visits: ch.visits, value: ch.visits ? ch.wins / ch.visits : 0 }))
      .sort((a, b) => a.move - b.move);
  }

  /** The most visited move at the root (the move to play), or −1 before any simulation. */
  bestMove(): number {
    let best: MCTSNode | null = null;
    for (const ch of this.root.children) if (!best || ch.visits > best.visits) best = ch;
    return best ? best.move : -1;
  }

  /** Estimated probability (draws count half) that the player to move wins, from the best move. */
  winEstimate(): number {
    let best: MCTSNode | null = null;
    for (const ch of this.root.children) if (!best || ch.visits > best.visits) best = ch;
    return best && best.visits ? best.wins / best.visits : 0.5;
  }

  /** Follow the most visited child from the root: the line the search expects. */
  principalVariation(maxLength = 42): MCTSNode[] {
    const out: MCTSNode[] = [];
    let node = this.root;
    while (node.children.length && out.length < maxLength) {
      let best = node.children[0];
      for (const ch of node.children) if (ch.visits > best.visits) best = ch;
      if (best.visits < 2) break;
      out.push(best);
      node = best;
    }
    return out;
  }
}

/** Run a complete search and return the chosen column. */
export function mctsMove(game: Connect4, simulations: number, opts: MCTSOptions): number {
  const search = new MCTS(game, opts);
  search.run(simulations);
  return search.bestMove();
}
