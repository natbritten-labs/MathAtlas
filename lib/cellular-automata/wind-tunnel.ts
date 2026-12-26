import { STORED_FLOWS } from './stored-flows';
import { driftAt, fillGas, isWall, newTunnel, runTunnel, setWall, spin, type Tunnel } from './gas';

/* What the wind tunnel demo needs from the gas, in a form that can run in a worker or on the page. */

export const TUNNEL = { width: 720, height: 320, block: 8, density: 0.28 };
export type Shape = 'disc' | 'plate' | 'wing' | 'none';
export type Ask =
  | { kind: 'start'; speed: number; shape: Shape; seed: number; grown: boolean }
  | { kind: 'speed'; speed: number }
  | { kind: 'wall'; x: number; y: number; radius: number; solid: boolean }
  | { kind: 'run'; steps: number };
export interface Frame {
  step: number;
  across: number;
  down: number;
  spin: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  /** One byte for each 4 × 4 cells: solid or not. */
  walls: Uint8Array;
}
const DEEP = Math.sqrt(3) / 2;
/** Whether a cell lies in the obstacle. Rows are closer together than cells in a row. */
export function inShape(shape: Shape, x: number, y: number): boolean {
  const u = x - 170;
  const v = (y - TUNNEL.height / 2 - 3) * DEEP;
  if (shape === 'disc') return u * u + v * v < 45 * 45;
  if (shape === 'plate') return Math.abs(u) < 6 && Math.abs(v) < 45;
  if (shape === 'wing') {
    // A thin drop, tilted by 18 degrees.
    const [c, s] = [Math.cos(0.32), Math.sin(0.32)];
    const [a, b] = [(u * c + v * s) / 150 + 0.3, (-u * s + v * c) / 150];
    return a > 0 && a < 1 && Math.abs(b) < 0.6 * 0.18 * (2.97 * Math.sqrt(a) - 1.26 * a - 3.52 * a * a + 2.84 * a ** 3 - 1.03 * a ** 4);
  }
  return false;
}
/**
 * Averages of a flow that has had time to develop, on a grid of 45 × 20 places: for each the density as a multiple of the
 * usual one, and the drift along and across, one signed byte each. Bytes are written in base64.
 */
export interface StoredFlow {
  /** Steps this program had run from an even wind when the averages were taken. */
  step: number;
  bytes: string;
}
export const STORED = { across: 45, down: 20, speed: 0.35 };
const [DENSE, DRIFT] = [250, 160];
export function packFlow(t: Tunnel): StoredFlow {
  const { across, down } = STORED;
  const side = t.across / across;
  const full = t.d * 7 * t.block * t.block;
  let text = '';
  const byte = (v: number) => (text += String.fromCharCode(Math.max(-127, Math.min(127, Math.round(v))) & 255));
  for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) {
    let [m, x, y] = [0, 0, 0];
    for (let b = 0; b < side; b++) for (let a = 0; a < side; a++) {
      const at = (j * side + b) * t.across + i * side + a;
      m += t.mass[at];
      x += t.mx[at];
      y += t.my[at];
    }
    byte((m / (side * side * full) - 1) * DENSE);
    byte(m ? (x / m) * DRIFT : 0);
    byte(m ? (y / m) * DRIFT : 0);
  }
  return { step: t.gas.step, bytes: btoa(text) };
}
/** Density and drift anywhere in a stored flow, between the places by straight lines. */
export function readFlow(f: StoredFlow): (x: number, y: number) => [number, number, number] {
  const { across, down } = STORED;
  const text = atob(f.bytes);
  const at = (i: number, j: number, k: number) => {
    const v = text.charCodeAt((j * across + i) * 3 + k);
    return v > 127 ? v - 256 : v;
  };
  return (x, y) => {
    const u = Math.max(0, Math.min(across - 1, (x / TUNNEL.width) * across - 0.5));
    const v = Math.max(0, Math.min(down - 1, (y / TUNNEL.height) * down - 0.5));
    const [i, j] = [Math.min(across - 2, Math.floor(u)), Math.min(down - 2, Math.floor(v))];
    const [p, q] = [u - i, v - j];
    const mix = (k: number) => (1 - q) * ((1 - p) * at(i, j, k) + p * at(i + 1, j, k)) + q * ((1 - p) * at(i, j + 1, k) + p * at(i + 1, j + 1, k));
    // Places inside the obstacle hold no gas; next to them the density is taken as usual.
    const dense = 1 + mix(0) / DENSE;
    return [mix(1) / DRIFT, mix(2) / DRIFT, dense < 0.8 ? 1 : dense];
  };
}
export class TunnelRunner {
  readonly t: Tunnel;
  /** With `grown` the gas is filled in at random to match the stored averages, and runs on from there. */
  constructor(speed: number, shape: Shape, seed: number, grown = false) {
    this.t = newTunnel(TUNNEL.width, TUNNEL.height, TUNNEL.block, { d: TUNNEL.density, speed, seed });
    for (let y = 0; y < TUNNEL.height; y++) for (let x = 0; x < TUNNEL.width; x++) if (inShape(shape, x, y)) setWall(this.t, x, y, true);
    const stored = grown && shape !== 'none' ? STORED_FLOWS[shape] : null;
    if (stored) {
      const flow = readFlow(stored);
      const { t } = this;
      const k = speed / STORED.speed;
      fillGas(t.gas, t.d, (x, y) => {
        const [ux, uy, dense] = flow(x, y);
        return [k * ux, k * uy, dense];
      }, t.random);
      t.gas.step = stored.step;
      // One reading without memory, so that the first picture shows this gas and nothing else.
      runTunnel(t, 0, 0);
    }
  }
  speed(v: number) {
    this.t.speed = v;
  }
  wall(x: number, y: number, radius: number, solid: boolean) {
    for (let j = -radius; j <= radius; j++) for (let i = -radius; i <= radius; i++) if (i * i + j * j <= radius * radius) setWall(this.t, x + i, y + j, solid);
  }
  run(steps: number): Frame {
    runTunnel(this.t, steps, 0.85);
    const { across, down, gas } = this.t;
    const n = across * down;
    const f: Frame = { step: gas.step, across, down, spin: new Float32Array(n), vx: new Float32Array(n), vy: new Float32Array(n), walls: new Uint8Array((gas.width / 4) * (gas.height / 4)) };
    for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) {
      const at = j * across + i;
      [f.vx[at], f.vy[at]] = driftAt(this.t, i, j);
      f.spin[at] = spin(this.t, i, j);
    }
    for (let y = 0; y < gas.height; y += 4) for (let x = 0; x < gas.width; x += 4) f.walls[(y / 4) * (gas.width / 4) + x / 4] = isWall(this.t, x + 2, y + 2) ? 1 : 0;
    return f;
  }
}
/** Answers one request. Both the worker and the page use this. */
export function serve(runner: TunnelRunner | null, ask: Ask): { runner: TunnelRunner | null; frame: Frame | null } {
  if (ask.kind === 'start') return { runner: new TunnelRunner(ask.speed, ask.shape, ask.seed, ask.grown), frame: null };
  if (ask.kind === 'speed') runner?.speed(ask.speed);
  if (ask.kind === 'wall') runner?.wall(ask.x, ask.y, ask.radius, ask.solid);
  return { runner, frame: ask.kind === 'run' && runner ? runner.run(ask.steps) : null };
}
