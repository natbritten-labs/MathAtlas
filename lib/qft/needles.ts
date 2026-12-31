/**
 * A table of compass needles that turn in the plane: the classical XY model with inertia.
 *
 * Needle i has an angle θᵢ and a rate of turning pᵢ, and
 *   dθᵢ/dt = pᵢ,   dpᵢ/dt = Σ sin(θⱼ − θᵢ) − γpᵢ + √(2γT) ξᵢ(t),
 * summed over its four neighbours on a square grid whose opposite edges are joined. The energy is
 *   E = Σ ½pᵢ² + Σ (1 − cos(θᵢ − θⱼ)),
 * so the coupling, the moment of inertia and the distance between needles are all 1. γ is friction, T is the
 * temperature, and ξ is noise. Nothing in the rule changes if every needle is turned by the same amount.
 *
 * The room runs this rule on the graphics card. This is the same step, for the tests, and the counting the room does.
 */
import type { Rng } from './numerics';

export interface Needles {
  width: number;
  height: number;
  angle: Float32Array | Float64Array;
}

export interface Turning extends Needles {
  rate: Float64Array;
}

export interface Weather {
  friction: number;
  temperature: number;
}

export interface Vortex {
  /** The middle of the four needles round it, in steps of the grid */
  x: number;
  y: number;
  /** How often the needles turn as you go round it anticlockwise */
  winding: 1 | -1;
}

const TAU = 2 * Math.PI;

/** The shorter way from one angle to another */
const shorter = (turn: number) => turn - TAU * Math.round(turn / TAU);

/** One step in time: a kick, half a move, friction with noise, half a move (Leimkuhler and Matthews, 2013) */
export function stepNeedles(table: Turning, { friction, temperature }: Weather, dt: number, rng: Rng): void {
  const { width, height, angle, rate } = table;
  const torque = new Float64Array(angle.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const own = angle[i];
      torque[i] = Math.sin(angle[y * width + ((x + 1) % width)] - own) + Math.sin(angle[y * width + ((x + width - 1) % width)] - own)
        + Math.sin(angle[((y + 1) % height) * width + x] - own) + Math.sin(angle[((y + height - 1) % height) * width + x] - own);
    }
  }
  const { keep, noise } = rubbing(friction, temperature, dt);
  for (let i = 0; i < angle.length; i++) {
    const kicked = rate[i] + dt * torque[i];
    const next = kicked * keep + (noise ? noise * rng.gaussian() : 0);
    angle[i] += 0.5 * dt * (kicked + next);
    rate[i] = next;
  }
}

/** What friction and noise do to a needle's rate in one step: keep this part of it, and add this much at random */
export function rubbing(friction: number, temperature: number, dt: number): { keep: number; noise: number } {
  const keep = Math.exp(-friction * dt);
  return { keep, noise: Math.sqrt(temperature * (1 - keep * keep)) };
}

export function needleEnergy({ width, height, angle, rate }: Turning): number {
  let sum = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      sum += 0.5 * rate[i] ** 2 + 2 - Math.cos(angle[y * width + ((x + 1) % width)] - angle[i])
        - Math.cos(angle[((y + 1) % height) * width + x] - angle[i]);
    }
  }
  return sum;
}

/**
 * Every small square of four needles round which they turn once. Between neighbours the turn is taken the shorter way,
 * so round any square the turns add up to −1, 0 or 1 whole turns (or, never in practice, to 2). On a grid with its
 * edges joined every side belongs to two squares, in opposite senses, and so all the windings together make 0.
 */
export function findVortices({ width, height, angle }: Needles): Vortex[] {
  const found: Vortex[] = [];
  for (let y = 0; y < height; y++) {
    const up = (y + 1) % height;
    for (let x = 0; x < width; x++) {
      const right = (x + 1) % width;
      const [a, b, c, d] = [angle[y * width + x], angle[y * width + right], angle[up * width + right], angle[up * width + x]];
      const turns = Math.round((shorter(b - a) + shorter(c - b) + shorter(d - c) + shorter(a - d)) / TAU);
      if (turns) found.push({ x: x + 0.5, y: y + 0.5, winding: turns > 0 ? 1 : -1 });
    }
  }
  return found;
}

/** How far the needles agree, from 0 (every direction alike) to 1 (all the same) */
export function alignment({ angle }: Needles): number {
  let [c, s] = [0, 0];
  for (let i = 0; i < angle.length; i++) { c += Math.cos(angle[i]); s += Math.sin(angle[i]); }
  return Math.hypot(c, s) / angle.length;
}

/** The rate at which a gentle wave with wave numbers kx and ky swings, without friction: close to |k| for long waves */
export function waveRate(kx: number, ky: number): number {
  return 2 * Math.hypot(Math.sin(kx / 2), Math.sin(ky / 2));
}
