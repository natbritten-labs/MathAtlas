/**
 * Noughts and crosses, an exact minimax solver, and the tabular self-play
 * learner of Sutton & Barto’s chapter 1.
 *
 * A position is a board of 9 cells (0 empty, 1 = X, 2 = O; X moves first),
 * encoded as a base-3 number Σ cellᵢ · 3ⁱ. The learner keeps one value per
 * *afterstate* — the board just after a move — estimating the result for the
 * player who just moved (win 1, draw ½, loss 0). It moves greedily on those
 * values with probability 1 − ε and at random otherwise, and after each greedy
 * move nudges its previous afterstate toward the new one by TD(0):
 * V(a) ← V(a) + α[V(a′) − V(a)]. Because an afterstate records whose move it
 * was, one table serves both sides, so in self-play the agent learns from
 * every move of both players.
 */

import { argmax, mulberry32, randInt, type Rng } from './random';

export type Board = number[];

const POW3 = [1, 3, 9, 27, 81, 243, 729, 2187, 6561];
const N_CODES = 19683;

const LINES: readonly [number, number, number][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function emptyBoard(): Board {
  return [0, 0, 0, 0, 0, 0, 0, 0, 0];
}

export function encode(b: ArrayLike<number>): number {
  let c = 0;
  for (let i = 0; i < 9; i++) c += b[i] * POW3[i];
  return c;
}

export function decode(code: number): Board {
  const b = emptyBoard();
  for (let i = 0; i < 9; i++) {
    b[i] = code % 3;
    code = Math.floor(code / 3);
  }
  return b;
}

/** 1 or 2 if that player has three in a row, otherwise 0. */
export function winnerOf(b: ArrayLike<number>): 0 | 1 | 2 {
  for (const [i, j, k] of LINES) {
    const v = b[i];
    if (v !== 0 && v === b[j] && v === b[k]) return v as 1 | 2;
  }
  return 0;
}

/** The winning line, if any. */
export function winningLineOf(b: ArrayLike<number>): readonly [number, number, number] | null {
  for (const line of LINES) {
    const v = b[line[0]];
    if (v !== 0 && v === b[line[1]] && v === b[line[2]]) return line;
  }
  return null;
}

function isFull(b: ArrayLike<number>): boolean {
  for (let i = 0; i < 9; i++) if (b[i] === 0) return false;
  return true;
}

/** The game is over: a win or a full board. */
export function isOver(b: ArrayLike<number>): boolean {
  return winnerOf(b) !== 0 || isFull(b);
}

/** Whose move it is: X (1) when the counts are equal. */
export function toMoveOf(b: ArrayLike<number>): 1 | 2 {
  let n = 0;
  for (let i = 0; i < 9; i++) if (b[i] !== 0) n++;
  return n % 2 === 0 ? 1 : 2;
}

export function legalMoves(b: ArrayLike<number>): number[] {
  if (winnerOf(b)) return [];
  const out: number[] = [];
  for (let i = 0; i < 9; i++) if (b[i] === 0) out.push(i);
  return out;
}

/** Every position reachable from the empty board by legal play (play stops at a win). */
export function reachablePositions(): Set<number> {
  const seen = new Set<number>();
  const stack: Board[] = [emptyBoard()];
  seen.add(0);
  while (stack.length) {
    const b = stack.pop()!;
    const p = toMoveOf(b);
    for (const m of legalMoves(b)) {
      b[m] = p;
      const c = encode(b);
      if (!seen.has(c)) {
        seen.add(c);
        stack.push([...b]);
      }
      b[m] = 0;
    }
  }
  return seen;
}

// ---------------------------------------------------------------------------
// Minimax

const solved = new Int8Array(N_CODES).fill(2);

/** Game-theoretic value for the player to move: +1 win, 0 draw, −1 loss. */
export function minimaxValue(b: Board): number {
  const code = encode(b);
  if (solved[code] !== 2) return solved[code];
  let v: number;
  const w = winnerOf(b);
  if (w) v = -1; // the previous mover just won
  else if (isFull(b)) v = 0;
  else {
    v = -1;
    const p = toMoveOf(b);
    for (let m = 0; m < 9 && v < 1; m++) {
      if (b[m] !== 0) continue;
      b[m] = p;
      const child = 0 - minimaxValue(b) || 0;
      b[m] = 0;
      if (child > v) v = child;
    }
  }
  solved[code] = v;
  return v;
}

/** The value of each legal move for the player to move (+1, 0, −1), by cell. */
export function minimaxMoveValues(b: Board): Map<number, number> {
  const out = new Map<number, number>();
  const p = toMoveOf(b);
  for (const m of legalMoves(b)) {
    b[m] = p;
    out.set(m, 0 - minimaxValue(b) || 0);
    b[m] = 0;
  }
  return out;
}

/** A perfect move, chosen uniformly among the optimal ones. */
function perfectMove(b: Board, rng: Rng): number {
  const vals = minimaxMoveValues(b);
  let best = -2;
  for (const v of vals.values()) if (v > best) best = v;
  const opts = [...vals].filter(([, v]) => v === best).map(([m]) => m);
  return opts[randInt(rng, opts.length)];
}

function randomMove(b: Board, rng: Rng): number {
  const ms = legalMoves(b);
  return ms[randInt(rng, ms.length)];
}

// ---------------------------------------------------------------------------
// The learner

type TrainingMode = 'self-play' | 'vs-random';

export interface SelfPlayOptions {
  alpha: number;
  epsilon: number;
  mode: TrainingMode;
  /**
   * Games over which the step size shrinks linearly from α to 5% of α (then
   * stays there). With a constant step size the values keep jittering and the
   * greedy policy can slip in and out of perfect play; omit for constant α.
   */
  anneal?: number;
  seed?: number;
}

/** The demo’s defaults (also used by the tests that check them). */
export const SELF_PLAY_BUDGET = 100000;
export const SELF_PLAY_DEFAULTS: SelfPlayOptions = { alpha: 0.3, epsilon: 0.2, mode: 'self-play', anneal: SELF_PLAY_BUDGET };
/** The demo evaluates the agent every this many training games. */
export const EVAL_EVERY = 2000;

export class TicTacToeAgent {
  /** Afterstate values for the player who just moved. Terminal afterstates are fixed. */
  readonly V: Float64Array;
  /** Number of TD updates applied to each afterstate. */
  readonly visits: Uint32Array;
  opts: SelfPlayOptions;
  rng: Rng;
  games = 0;
  /** Results of training games from X’s point of view. */
  xWins = 0;
  oWins = 0;
  draws = 0;

  constructor(opts: SelfPlayOptions) {
    this.opts = { ...opts };
    this.rng = mulberry32(opts.seed ?? 1);
    this.V = new Float64Array(N_CODES).fill(0.5);
    this.visits = new Uint32Array(N_CODES);
    // Fix the values of terminal afterstates: a move that wins is worth 1, one that fills the board ½.
    for (const code of reachablePositions()) {
      const b = decode(code);
      if (winnerOf(b)) this.V[code] = 1;
      else if (isFull(b)) this.V[code] = 0.5;
    }
  }

  /** The step size in use now. */
  get stepSize(): number {
    const { alpha, anneal } = this.opts;
    return anneal ? alpha * Math.max(0.05, 1 - this.games / anneal) : alpha;
  }

  /** Value, for the mover, of playing cell m in board b. */
  moveValue(b: Board, m: number): number {
    const p = toMoveOf(b);
    return this.V[encode(b) + p * POW3[m]];
  }

  /** The learned value of every legal move, by cell (NaN where illegal). */
  moveValues(b: Board): number[] {
    const out = new Array<number>(9).fill(NaN);
    for (const m of legalMoves(b)) out[m] = this.moveValue(b, m);
    return out;
  }

  /** The greedy move (random among ties). */
  greedyMove(b: Board, rng: Rng = this.rng): number {
    const ms = legalMoves(b);
    const vals = ms.map((m) => this.moveValue(b, m));
    return ms[argmax(vals, rng)];
  }

  /**
   * Play one training game and learn from it. In self-play the agent plays
   * both sides; against a random opponent it plays X and O on alternate games
   * and learns only from its own moves. Returns the winner (0 for a draw).
   */
  trainGame(): 0 | 1 | 2 {
    const { epsilon, mode } = this.opts;
    const alpha = this.stepSize;
    const rng = this.rng;
    const agentSide: 1 | 2 | 0 = mode === 'self-play' ? 0 : this.games % 2 === 0 ? 1 : 2;
    const b = emptyBoard();
    const prev = [-1, -1, -1]; // previous afterstate per player
    let p: 1 | 2 = 1;
    let result: 0 | 1 | 2 = 0;
    for (;;) {
      const learning = agentSide === 0 || agentSide === p;
      let m: number;
      let greedy = false;
      if (!learning) m = randomMove(b, rng);
      else if (rng() < epsilon) m = randomMove(b, rng);
      else {
        m = this.greedyMove(b, rng);
        greedy = true;
      }
      b[m] = p;
      const after = encode(b);
      if (learning) {
        // TD(0) after greedy moves only, as in Sutton & Barto’s example.
        if (greedy && prev[p] >= 0) {
          this.V[prev[p]] += alpha * (this.V[after] - this.V[prev[p]]);
          this.visits[prev[p]]++;
        }
        prev[p] = after;
      }
      const w = winnerOf(b);
      if (w || isFull(b)) {
        result = w;
        // The other player’s last afterstate learns the outcome: a loss (0) or a draw (½).
        const q = p === 1 ? 2 : 1;
        if (prev[q] >= 0 && (agentSide === 0 || agentSide === q)) {
          const target = w ? 0 : 0.5;
          this.V[prev[q]] += alpha * (target - this.V[prev[q]]);
          this.visits[prev[q]]++;
        }
        break;
      }
      p = p === 1 ? 2 : 1;
    }
    this.games++;
    if (result === 1) this.xWins++;
    else if (result === 2) this.oWins++;
    else this.draws++;
    return result;
  }
}

export type Opponent = 'random' | 'perfect';

/** Play one game between the greedy agent and an opponent; returns the result for the agent (+1, 0, −1). */
function playAgainst(agent: TicTacToeAgent, agentSide: 1 | 2, opponent: Opponent, rng: Rng): number {
  const b = emptyBoard();
  let p: 1 | 2 = 1;
  for (;;) {
    const m =
      p === agentSide ? agent.greedyMove(b, rng) : opponent === 'random' ? randomMove(b, rng) : perfectMove(b, rng);
    b[m] = p;
    const w = winnerOf(b);
    if (w) return w === agentSide ? 1 : -1;
    if (isFull(b)) return 0;
    p = p === 1 ? 2 : 1;
  }
}

export interface MatchResult {
  wins: number;
  draws: number;
  losses: number;
}

/** `games` games, half as X and half as O. */
export function evaluateAgent(agent: TicTacToeAgent, opponent: Opponent, games: number, rng: Rng): MatchResult {
  const r: MatchResult = { wins: 0, draws: 0, losses: 0 };
  for (let i = 0; i < games; i++) {
    const v = playAgainst(agent, i % 2 === 0 ? 1 : 2, opponent, rng);
    if (v > 0) r.wins++;
    else if (v < 0) r.losses++;
    else r.draws++;
  }
  return r;
}
