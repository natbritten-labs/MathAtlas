import { driftAt, isWall, newTunnel, runTunnel, setWall, spin, type Tunnel } from './gas';

/* What the wind tunnel demo needs from the gas, in a form that can run in a worker or on the page. */

export const TUNNEL = { width: 720, height: 320, block: 8, density: 0.28 };
export type Shape = 'disc' | 'plate' | 'wing' | 'none';
export type Ask =
  | { kind: 'start'; speed: number; shape: Shape; seed: number }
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
export class TunnelRunner {
  private t: Tunnel;
  constructor(speed: number, shape: Shape, seed: number) {
    this.t = newTunnel(TUNNEL.width, TUNNEL.height, TUNNEL.block, { d: TUNNEL.density, speed, seed });
    for (let y = 0; y < TUNNEL.height; y++) for (let x = 0; x < TUNNEL.width; x++) if (inShape(shape, x, y)) setWall(this.t, x, y, true);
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
  if (ask.kind === 'start') return { runner: new TunnelRunner(ask.speed, ask.shape, ask.seed), frame: null };
  if (ask.kind === 'speed') runner?.speed(ask.speed);
  if (ask.kind === 'wall') runner?.wall(ask.x, ask.y, ask.radius, ask.solid);
  return { runner, frame: ask.kind === 'run' && runner ? runner.run(ask.steps) : null };
}
