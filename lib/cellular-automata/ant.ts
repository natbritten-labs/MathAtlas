/**
 * Langton's ant (Langton 1986) on an unlimited plane: on a white square turn right, on a black one turn left, switch the
 * colour of the square, and step forward.
 */
const SIDE = 64;
const key = (x: number, y: number) => (x + 33554432) * 67108864 + (y + 33554432);

export class Ant {
  x = 0;
  /** Counted downwards. */
  y = 0;
  /** 0 up, 1 right, 2 down, 3 left. */
  heading = 0;
  steps = 0;
  black = 0;
  /** Steps in a row whose turn was the same as 104 steps earlier. */
  matching = 0;
  box = { x0: 0, y0: 0, x1: 0, y1: 0 };
  private past = new Uint8Array(104);
  private tiles = new Map<number, Uint8Array>();
  constructor(squares: readonly (readonly [number, number])[] = []) {
    for (const [x, y] of squares) this.set(x, y, true);
  }
  private tile(x: number, y: number, make: boolean): Uint8Array | undefined {
    const k = key(Math.floor(x / SIDE), Math.floor(y / SIDE));
    let t = this.tiles.get(k);
    if (!t && make) this.tiles.set(k, (t = new Uint8Array(SIDE * SIDE)));
    return t;
  }
  get(x: number, y: number): number {
    return this.tile(x, y, false)?.[(((y % SIDE) + SIDE) % SIDE) * SIDE + (((x % SIDE) + SIDE) % SIDE)] ?? 0;
  }
  set(x: number, y: number, on: boolean): void {
    const t = this.tile(x, y, true)!;
    const i = (((y % SIDE) + SIDE) % SIDE) * SIDE + (((x % SIDE) + SIDE) % SIDE);
    if (!!t[i] === on) return;
    t[i] = on ? 1 : 0;
    this.black += on ? 1 : -1;
    this.stretch(x, y);
  }
  private stretch(x: number, y: number) {
    const b = this.box;
    if (x < b.x0) b.x0 = x;
    if (x > b.x1) b.x1 = x;
    if (y < b.y0) b.y0 = y;
    if (y > b.y1) b.y1 = y;
  }
  step(n = 1): void {
    for (let k = 0; k < n; k++) {
      const { x, y } = this;
      const t = this.tile(x, y, true)!;
      const i = (y & (SIDE - 1)) * SIDE + (x & (SIDE - 1));
      const was = t[i];
      t[i] = was ? 0 : 1;
      this.black += was ? -1 : 1;
      this.heading = (this.heading + (was ? 3 : 1)) & 3;
      const at = this.steps % 104;
      this.matching = this.steps >= 104 && this.past[at] === was ? this.matching + 1 : 0;
      this.past[at] = was;
      if (this.heading === 0) this.y--;
      else if (this.heading === 1) this.x++;
      else if (this.heading === 2) this.y++;
      else this.x--;
      this.steps++;
      this.stretch(this.x, this.y);
    }
  }
}
/**
 * Counts how often the ant has gone round, by the moments when it first pushes the box of visited squares out to the west
 * after pushing it out on another side.
 */
export class Rounds {
  private box: Ant['box'];
  private side = '';
  private last = 0;
  /** Steps taken by each full round. */
  steps: number[] = [];
  constructor(ant: Ant) {
    this.box = { ...ant.box };
  }
  look(ant: Ant): void {
    const [a, b] = [this.box, ant.box];
    const side = b.x0 < a.x0 ? 'west' : b.x1 > a.x1 ? 'east' : b.y0 < a.y0 ? 'north' : b.y1 > a.y1 ? 'south' : '';
    if (!side) return;
    if (side === 'west' && this.side !== 'west') {
      if (this.last) this.steps.push(ant.steps - this.last);
      this.last = ant.steps;
    }
    this.side = side;
    Object.assign(a, b);
  }
}
/** Steps by which each round from the ten squares is longer than the one before last, once the pattern has set in. */
export const LONGER = 256;

/** A run this long with the same 104 turns over and over is taken for a highway. */
export const HIGHWAY = 104 * 20;

/**
 * Ten black squares from which, it is claimed, the ant never builds a highway: published by the anonymous author offroad-ant on
 * 25 December 2026 with a proof in Lean. The first such start, with 741 squares, was announced by Benjamin Gundersen on 16 December 2026.
 */
export const TEN_SQUARES: readonly (readonly [number, number])[] = (
  [[-2, 1], [0, 6], [1, 7], [2, 0], [3, 3], [3, 9], [6, 5], [7, 1], [9, -2], [11, -3]] as const
).map(([x, y]) => [x, -y] as const);
