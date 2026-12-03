/**
 * "Catch": a 10 × 10 pixel game for the Deep Q-Learning lesson.
 *
 * A ball appears in a random column of the top row and falls one row per
 * step; in the drifting variant it also moves one column sideways per step,
 * bouncing off the side walls. A 3-pixel paddle on the bottom row moves left,
 * stays or moves right. When the ball reaches the bottom row (after exactly
 * 9 steps) the episode ends with +1 if the paddle is under it and −1 if not.
 *
 * The agent sees only the pixels: `encodeCatch` lights the ball pixel and the
 * three paddle pixels of a 100-value frame.
 */

import { randInt, type Rng } from './random';

export const CATCH_SIZE = 10;
export const CATCH_PIXELS = CATCH_SIZE * CATCH_SIZE;
/** Steps from the ball appearing to the ball reaching the bottom row. */
export const CATCH_STEPS = CATCH_SIZE - 1;
/** Actions: 0 = left, 1 = stay, 2 = right. */
export const CATCH_ACTIONS = 3;

export interface CatchState {
  ballX: number;
  ballY: number;
  /** Sideways drift per step: 0, or ±1 in the drifting variant. */
  dx: number;
  /** Column of the paddle’s centre, 1 … 8. */
  paddle: number;
}

export interface CatchStep {
  state: CatchState;
  reward: number;
  done: boolean;
  caught: boolean;
}

export function resetCatch(rng: Rng, drift = false): CatchState {
  const dx = drift ? [-1, 0, 1][randInt(rng, 3)] : 0;
  return {
    ballX: randInt(rng, CATCH_SIZE),
    ballY: 0,
    dx,
    paddle: 1 + randInt(rng, CATCH_SIZE - 2),
  };
}

/** A new ball at the top, keeping the paddle where it is (for continuing play). */
export function spawnBall(rng: Rng, paddle: number, drift = false): CatchState {
  const s = resetCatch(rng, drift);
  return { ...s, paddle };
}

/** Move the paddle, then let the ball fall one row (and drift, bouncing off the walls). */
export function catchStep(s: CatchState, action: number): CatchStep {
  const paddle = Math.max(1, Math.min(CATCH_SIZE - 2, s.paddle + (action - 1)));
  let ballX = s.ballX + s.dx;
  let dx = s.dx;
  if (ballX < 0 || ballX >= CATCH_SIZE) {
    dx = -dx;
    ballX = s.ballX + dx;
  }
  const ballY = s.ballY + 1;
  const state = { ballX, ballY, dx, paddle };
  if (ballY >= CATCH_SIZE - 1) {
    const caught = Math.abs(ballX - paddle) <= 1;
    return { state, reward: caught ? 1 : -1, done: true, caught };
  }
  return { state, reward: 0, done: false, caught: false };
}

/** Write the frame for state `s` into `out` (length 100, row-major, top row first). */
export function encodeCatch(s: CatchState, out: Float64Array = new Float64Array(CATCH_PIXELS)): Float64Array {
  out.fill(0);
  const bottom = (CATCH_SIZE - 1) * CATCH_SIZE;
  for (let k = -1; k <= 1; k++) out[bottom + s.paddle + k] = 1;
  out[s.ballY * CATCH_SIZE + s.ballX] = 1;
  return out;
}

/** Indices of the lit pixels (ball first, then the paddle), for fast sparse networks. */
export function litPixels(s: CatchState): number[] {
  const bottom = (CATCH_SIZE - 1) * CATCH_SIZE;
  const ball = s.ballY * CATCH_SIZE + s.ballX;
  const out = [ball];
  for (let k = -1; k <= 1; k++) {
    const p = bottom + s.paddle + k;
    if (p !== ball) out.push(p);
  }
  return out;
}

/** The action a perfect player would take: move towards where the ball will land. */
export function landingColumn(s: CatchState): number {
  let x = s.ballX;
  let dx = s.dx;
  for (let y = s.ballY; y < CATCH_SIZE - 1; y++) {
    let nx = x + dx;
    if (nx < 0 || nx >= CATCH_SIZE) {
      dx = -dx;
      nx = x + dx;
    }
    x = nx;
  }
  return x;
}

/* ------------------------------------------------------------------------ */
/* Exact optimal values, for checking what a network predicts                */
/* ------------------------------------------------------------------------ */

const N_NONTERMINAL = 3 * CATCH_SIZE * (CATCH_SIZE - 1) * (CATCH_SIZE - 2);

function catchIndex(s: CatchState): number {
  return (((s.dx + 1) * CATCH_SIZE + s.ballX) * (CATCH_SIZE - 1) + s.ballY) * (CATCH_SIZE - 2) + (s.paddle - 1);
}

/**
 * Optimal state values V*(s) of Catch by value iteration. In continuing play a
 * landing ball is replaced by a new one at the top (paddle unchanged) and the
 * values add up over balls; otherwise the episode ends when the ball lands.
 * Returns a lookup function.
 */
export function catchOptimalValues(gamma: number, { continuing = false, drift = false } = {}): (s: CatchState) => number {
  const V = new Float64Array(N_NONTERMINAL);
  const dxs = drift ? [-1, 0, 1] : [0];
  // Expected value of a freshly spawned ball, for each paddle position.
  const spawnValue = (paddle: number) => {
    let sum = 0;
    for (const dx of dxs) for (let x = 0; x < CATCH_SIZE; x++) sum += V[catchIndex({ ballX: x, ballY: 0, dx, paddle })];
    return sum / (dxs.length * CATCH_SIZE);
  };
  for (let sweep = 0; sweep < 5000; sweep++) {
    let change = 0;
    for (let y = CATCH_SIZE - 2; y >= 0; y--) {
      for (const dx of dxs) {
        for (let x = 0; x < CATCH_SIZE; x++) {
          for (let p = 1; p <= CATCH_SIZE - 2; p++) {
            const s = { ballX: x, ballY: y, dx, paddle: p };
            let best = -Infinity;
            for (let a = 0; a < CATCH_ACTIONS; a++) {
              const r = catchStep(s, a);
              const future = r.done ? (continuing ? spawnValue(r.state.paddle) : 0) : V[catchIndex(r.state)];
              best = Math.max(best, r.reward + gamma * future);
            }
            const i = catchIndex(s);
            change = Math.max(change, Math.abs(best - V[i]));
            V[i] = best;
          }
        }
      }
    }
    if (change < 1e-10) break;
  }
  return (s: CatchState) => V[catchIndex(s)];
}
