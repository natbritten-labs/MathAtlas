import { smooth } from '@/components/shared/room/stage';

interface Spot { x: number; y: number }
/** The part of the picture they may use, measured on the board: its middle, and how far it goes each way */
interface Field extends Spot { across: number; along: number }
interface Flyer extends Spot {
  /** How much larger it looks than on the board, because it is nearer to the eye */
  size: number;
  /** 0 on its seam, 1 in the spiral */
  up: number;
  /** How fast it moves, in tiles a second */
  vx: number;
  vy: number;
}

/** Seconds from the first wingbeat to the last landing */
export const FLIGHT = 12.5;
const RISE = 2.6;
const FALL = 2.4;
/** The middle of the board leaves last and lands first, by this much */
const LAG = 2.4;
/** How far each arm winds round from the middle to its tip */
const WIND = 3.4;
/** Half the room that one moth needs, at its size on the board */
const REACH = 0.5;

/**
 * All the moths of a board in one great turning spiral, which rises towards the eye. It opens out of the board and closes on
 * it again after one whole turn, so each comes back to its own seam. Each keeps to a place on an arm of the spiral, and
 * gives way when a neighbour comes too close. It leans, so that they grow large as they come round the near side.
 */
export class Swarm {
  readonly flyers: Flyer[];
  private readonly far: number[];
  private readonly angle: number[];
  /** From its seam round to its place on an arm */
  private readonly round: number[] = [];
  private readonly push: Spot[];
  private readonly grow: number;

  constructor(private readonly seats: Spot[], private readonly field: Field, private readonly upright: boolean) {
    const order = seats.map((_, i) => i).sort((i, j) => Math.hypot(seats[i].x, seats[i].y) - Math.hypot(seats[j].x, seats[j].y));
    this.far = [];
    order.forEach((i, k) => { this.far[i] = ((k + 0.6) / seats.length) ** 0.6; });
    // A crowd has less room for size
    this.grow = Math.min(1, (30 / seats.length) ** 0.4);
    this.angle = seats.map(({ x, y }) => Math.atan2(y, x));
    // Moths equally far out are shared among the arms, each to the one that is least far round
    const arms = Math.max(2, Math.round(Math.sqrt(seats.length / 6)));
    const turned = (i: number, arm: number) => {
      const a = (arm / arms) * 2 * Math.PI - WIND * this.far[i] - this.angle[i];
      return a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
    };
    for (let k = 0; k < order.length; k += arms) {
      const ring = order.slice(k, k + arms).sort((i, j) => this.angle[i] - this.angle[j]);
      const cost = (shift: number) => ring.reduce((sum, i, j) => sum + turned(i, j + shift) ** 2, 0);
      const shifts = Array.from({ length: arms }, (_, s) => s).sort((s, t) => cost(s) - cost(t));
      ring.forEach((i, j) => { this.round[i] = turned(i, j + shifts[0]); });
    }
    this.push = seats.map(() => ({ x: 0, y: 0 }));
    this.flyers = seats.map(({ x, y }) => ({ x, y, size: 1, up: 0, vx: 0, vy: 0 }));
    // Let them find room for themselves in the open spiral, before it is seen
    for (let i = 0; i < 160; i++) this.give(this.slots(FLIGHT * 0.3, 1), 0.3);
  }

  /** Move to this many seconds after the start */
  step(time: number, dt: number) {
    const now = this.slots(time);
    for (let i = 0; i < 4; i++) this.give(now, Math.min(0.5, dt * 9));
    this.flyers.forEach((f, i) => {
      const { x, y, size, up } = now[i];
      const free = 1 - (1 - up) ** 8;
      const [nx, ny] = [x + this.push[i].x * free, y + this.push[i].y * free];
      if (dt > 0) { f.vx = (nx - f.x) / dt; f.vy = (ny - f.y) / dt; }
      Object.assign(f, { x: nx, y: ny, size, up });
    });
  }

  private slots(time: number, open?: number) {
    const { field, upright } = this;
    return this.seats.map((seat, i) => {
      const far = this.far[i], late = LAG * (1 - far);
      const [from, to] = [late, FLIGHT - late];
      const up = open ?? smooth((time - from) / RISE) * smooth((to - time) / FALL);
      // They are straight above their seams before they come down, so that nobody crosses on the way
      const wind = open ?? smooth((time - from) / (RISE + 1.6)) * smooth((to - FALL * 0.55 - time) / 3.4);
      const t = Math.min(1, Math.max(0, (time - from) / (to - from)));
      // One turn, gathering speed and losing it again
      const a = this.angle[i] + this.round[i] * wind + 2 * Math.PI * (t - Math.sin(2 * Math.PI * t) * 0.11);
      const [c, s] = [Math.cos(a), Math.sin(a)];
      // The spiral fills a rounded oblong
      const wide = far / (c ** 4 + s ** 4) ** 0.25;
      const near = 0.5 + 0.5 * Math.cos(a - (upright ? -1.7 : -0.5));
      const size = 1 + up * this.grow * (0.10 + 0.20 * far + (upright ? 1.4 : 1.8) * near ** 2 * far ** 2.2);
      const [ax, ay] = [Math.max(0.1, field.across - REACH * size), Math.max(0.1, field.along - REACH * size)];
      const r = Math.hypot(seat.x, seat.y);
      return {
        x: r * c * (1 - up) + (field.x + ax * wide * c) * up,
        y: r * s * (1 - up) + (field.y + ay * wide * s) * up,
        size, up,
      };
    });
  }

  /** Those who are too close move apart, and whoever has room drifts back to its place */
  private give(at: { x: number; y: number; size: number; up: number }[], ease: number) {
    const { push, field } = this;
    const spot = at.map((p, i) => ({ x: p.x + push[i].x, y: p.y + push[i].y }));
    const by = at.map(() => ({ x: 0, y: 0 }));
    for (let i = 0; i < at.length; i++) for (let j = 0; j < i; j++) {
      const [dx, dy] = [spot[i].x - spot[j].x, spot[i].y - spot[j].y];
      const need = REACH * (at[i].size + at[j].size) * (1 - (1 - Math.min(at[i].up, at[j].up)) ** 8), gap = Math.hypot(dx, dy) + 1e-4;
      if (gap > need) continue;
      const k = (need - gap) / gap / 2;
      by[i].x += dx * k; by[i].y += dy * k; by[j].x -= dx * k; by[j].y -= dy * k;
    }
    at.forEach((p, i) => {
      push[i].x += (by[i].x - 0.08 * push[i].x) * ease;
      push[i].y += (by[i].y - 0.08 * push[i].y) * ease;
      // Nobody is cut off by the edge
      const [mx, my] = [Math.max(0, field.across - REACH * p.size), Math.max(0, field.along - REACH * p.size)];
      const k = Math.min(1, 1.5 * ease) * p.up, [x, y] = [p.x + push[i].x, p.y + push[i].y];
      push[i].x += (Math.min(field.x + mx, Math.max(field.x - mx, x)) - x) * k;
      push[i].y += (Math.min(field.y + my, Math.max(field.y - my, y)) - y) * k;
    });
  }
}
