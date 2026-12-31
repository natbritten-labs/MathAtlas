/**
 * A glider that learns to soar.
 *
 * A deliberately simple model, in the spirit of Reddy, Celani, Sejnowski and
 * Vergassola (PNAS 2016), who trained a glider in simulated turbulence. Here
 * the air is smooth, the glider keeps one airspeed, and it learns with one-step
 * SARSA on a table of 63 situations and 3 choices.
 *
 * Lengths are metres, times seconds, angles radians. x and y lie on the map,
 * z is height, and a positive bank turns anticlockwise seen from above.
 */

import { argmax, mulberry32, randInt, type Rng } from './random';

export const GRAVITY = 9.81;
/** Airspeed, always the same */
export const SPEED = 20;
/** How fast it sinks through still air with its wings level */
export const LEVEL_SINK = 0.9;
/** From the middle of the glider to a wing tip */
export const HALF_SPAN = 9;
/** The glider chooses once a second */
const CHOICE = 1;
/** One choice changes the bank by this much */
export const BANK_STEP = Math.PI / 18;
/** Banks run from −3 to 3 of those steps, so up to 30° */
export const MOST = 3;
export const START_HEIGHT = 500;
/** The rising air stops at this height, and a flight that gets here is over */
export const CEILING = 1250;
export const LONGEST = 600;

// ---------------------------------------------------------------------------
// Flight

/** Sink through still air. A banked wing carries more load, and sinks faster. */
export const sinkAt = (bank: number) => LEVEL_SINK / Math.cos(bank) ** 1.5;
const turnRate = (bank: number) => (GRAVITY * Math.tan(bank)) / SPEED;

// ---------------------------------------------------------------------------
// Air

export interface Column {
  x: number;
  y: number;
  /** Speed of the rising air in the middle */
  strength: number;
  /** The air rises inside this radius, and sinks slowly around it */
  radius: number;
  /** Which way it wanders on its way up */
  phase: number;
}

/** A column is never quite upright. Its middle wanders this far to each side, once in every 2π RUN of height. */
export const WANDER = 45;
export const RUN = 170;
export const middleAt = (c: Column, z: number): [number, number] =>
  [c.x + WANDER * Math.sin(z / RUN + c.phase), c.y + WANDER * Math.sin(z / (1.3 * RUN) + 2 * c.phase)];

/** (1 − r²/R²) e^(−r²/R²): over the whole plane, as much air sinks as rises */
export function columnLift(c: Column, x: number, y: number, z: number): number {
  // Too far away to matter
  const reach = WANDER + 3.5 * c.radius;
  if (Math.abs(x - c.x) > reach || Math.abs(y - c.y) > reach) return 0;
  const [mx, my] = middleAt(c, z);
  const u = ((x - mx) ** 2 + (y - my) ** 2) / (c.radius * c.radius);
  return u > 12 ? 0 : c.strength * (1 - u) * Math.exp(-u);
}

/** One column of rising air somewhere in every square of this size */
const PLOT = 680;

export class Air {
  /** Columns made by the visitor */
  readonly made: Column[] = [];
  private readonly plots = new Map<number, Column>();
  /** The square asked about last, and the columns in it and around it */
  private near = { i: NaN, j: NaN, columns: [] as Column[] };
  constructor(readonly seed: number) {}

  /** The column in one square of the map, the same every time it is asked for */
  column(i: number, j: number): Column {
    const key = (i + 32768) * 65536 + (j + 32768);
    let c = this.plots.get(key);
    if (!c) {
      const rng = mulberry32((this.seed * 7919 + Math.imul(i, 73856093)) ^ Math.imul(j, 19349663));
      rng();
      c = {
        x: (i + 0.2 + 0.6 * rng()) * PLOT, y: (j + 0.2 + 0.6 * rng()) * PLOT,
        strength: 3.8 + 1.7 * rng(), radius: 135 + 45 * rng(), phase: 2 * Math.PI * rng(),
      };
      this.plots.set(key, c);
    }
    return c;
  }

  /** How fast the air rises here */
  lift(x: number, y: number, z: number): number {
    const i = Math.floor(x / PLOT);
    const j = Math.floor(y / PLOT);
    if (i !== this.near.i || j !== this.near.j) {
      const columns: Column[] = [];
      for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) columns.push(this.column(a, b));
      this.near = { i, j, columns };
    }
    let w = 0;
    for (const c of this.near.columns) w += columnLift(c, x, y, z);
    for (const c of this.made) w += columnLift(c, x, y, z);
    return w;
  }
}

/** Air that does not move */
export const STILL: Pick<Air, 'lift'> = { lift: () => 0 };

// ---------------------------------------------------------------------------
// What it feels, and what it can choose

/** Smaller changes than these go unnoticed, in metres a second */
const FEEL_CHANGE = 0.12;
const FEEL_WINGS = 0.12;
const three = (x: number, least: number) => (x > least ? 2 : x < -least ? 0 : 1);

export const SITUATIONS = 3 * 3 * (2 * MOST + 1);
const CHOICES = 3;
/** Situation number, from the change in lift over the last second, the lift at the left wing less the right, and the bank */
export const situation = (change: number, wings: number, bank: number) =>
  (three(change, FEEL_CHANGE) * 3 + three(wings, FEEL_WINGS)) * (2 * MOST + 1) + bank + MOST;

export type Table = Float64Array[];
export const blankTable = (): Table => Array.from({ length: SITUATIONS }, () => new Float64Array(CHOICES));
export const copyTable = (q: Table): Table => q.map((row) => row.slice());

export interface Moment { x: number; y: number; z: number; heading: number; bank: number }

/** Pieces that each second of flight is worked out in */
const PIECES = 4;

export class Flight {
  x: number;
  y: number;
  z = START_HEIGHT;
  heading: number;
  /** In steps of 10° */
  bank = 0;
  time = 0;
  felt: number;
  over: 'landed' | 'top' | 'time' | null = null;
  constructor(readonly air: Pick<Air, 'lift'>, x: number, y: number, heading: number) {
    this.x = x;
    this.y = y;
    this.heading = heading;
    this.felt = air.lift(x, y, this.z);
    this.now = situation(0, this.wings(), 0);
  }
  /** The situation it is in */
  now: number;

  private wings(): number {
    const [nx, ny] = [-Math.sin(this.heading) * HALF_SPAN, Math.cos(this.heading) * HALF_SPAN];
    return this.air.lift(this.x + nx, this.y + ny, this.z) - this.air.lift(this.x - nx, this.y - ny, this.z);
  }

  /** Fly for one second. `choice` is 0, 1 or 2: bank further right, hold, or bank further left. Returns the height gained. */
  fly(choice: number, trace?: (m: Moment) => void): number {
    const from = this.bank;
    this.bank = Math.max(-MOST, Math.min(MOST, from + choice - 1));
    const [low, dt] = [this.z, CHOICE / PIECES];
    for (let i = 0; i < PIECES; i++) {
      // The roll takes the first half of the second
      const bank = (from + (this.bank - from) * Math.min(1, (i + 0.5) / (PIECES / 2))) * BANK_STEP;
      const w = turnRate(bank);
      const turn = w * dt;
      // Exactly along the arc of a circle
      const chord = Math.abs(turn) < 1e-9 ? SPEED * dt : (2 * SPEED * Math.sin(turn / 2)) / w;
      this.z += ((this.z < CEILING ? this.air.lift(this.x, this.y, this.z) : 0) - sinkAt(bank)) * dt;
      this.x += chord * Math.cos(this.heading + turn / 2);
      this.y += chord * Math.sin(this.heading + turn / 2);
      this.heading += turn;
      trace?.({ x: this.x, y: this.y, z: this.z, heading: this.heading, bank });
    }
    this.time += CHOICE;
    const lift = this.air.lift(this.x, this.y, this.z);
    this.now = situation(lift - this.felt, this.wings(), this.bank);
    this.felt = lift;
    if (this.z <= 0) this.over = 'landed';
    else if (this.z >= CEILING) this.over = 'top';
    else if (this.time >= LONGEST) this.over = 'time';
    return this.z - low;
  }
}

/** The best that a glider which knew everything could do in one column: the steady circle, among all banks, that climbs fastest */
export function bestCircle(c: Column): { bank: number; radius: number; climb: number } {
  let best = { bank: 0, radius: Infinity, climb: -Infinity };
  for (let k = 20; k <= 500; k++) {
    const bank = (k / 500) * MOST * BANK_STEP;
    const radius = SPEED ** 2 / (GRAVITY * Math.tan(bank));
    const climb = c.strength * (1 - (radius / c.radius) ** 2) * Math.exp(-((radius / c.radius) ** 2)) - sinkAt(bank);
    if (climb > best.climb) best = { bank, radius, climb };
  }
  return best;
}

// ---------------------------------------------------------------------------
// Learning

export const DISCOUNT = 0.98;
/** How far each value moves towards its new target, in the first flight. It shrinks with practice. */
const RATE = 0.1;
const CURIOUS = 0.25;

/** One-step SARSA: move the value of a choice part of the way to its reward plus the discounted value of the next choice */
export function nudge(q: Table, s: number, a: number, reward: number, next: number, nextChoice: number, rate: number): void {
  q[s][a] += rate * (reward + DISCOUNT * q[next][nextChoice] - q[s][a]);
}

/** The best choice it knows, or now and then any choice. Equal values are settled at random. */
export const choose = (row: ArrayLike<number>, curious: number, rng: Rng) => (rng() < curious ? randInt(rng, CHOICES) : argmax(row, rng));

export class Pupil {
  readonly q = blankTable();
  flights = 0;
  private readonly rng: Rng;
  constructor(readonly air: Air, seed: number) { this.rng = mulberry32(seed); }

  /** One practice flight, learning after every second of it */
  practise(start: { x: number; y: number; heading: number }, trace?: (m: Moment) => void): Flight {
    const f = new Flight(this.air, start.x, start.y, start.heading);
    const fade = 1 / (1 + this.flights / 400);
    const [rate, curious] = [Math.max(0.004, RATE * fade), Math.max(0.02, CURIOUS * fade)];
    let [s, a] = [f.now, choose(this.q[f.now], curious, this.rng)];
    while (!f.over) {
      const reward = f.fly(a, trace);
      const b = choose(this.q[f.now], curious, this.rng);
      nudge(this.q, s, a, reward, f.now, b, rate);
      [s, a] = [f.now, b];
    }
    this.flights++;
    return f;
  }
}

/** Somewhere over the valley, heading anywhere */
export function randomStart(rng: Rng, across = 900, along = 700) {
  return { x: (2 * rng() - 1) * across, y: (2 * rng() - 1) * along, heading: 2 * Math.PI * rng() };
}

/** Fly to the end with a finished table, never trying anything out of curiosity */
export function flyWith(q: Table, air: Pick<Air, 'lift'>, start: { x: number; y: number; heading: number }, rng: Rng, trace?: (m: Moment) => void): Flight {
  const f = new Flight(air, start.x, start.y, start.heading);
  while (!f.over) f.fly(choose(q[f.now], 0, rng), trace);
  return f;
}

/** How many of `count` test flights from random places end higher than they began */
export function countGains(q: Table, air: Pick<Air, 'lift'>, count: number, seed: number): number {
  const rng = mulberry32(seed);
  let gained = 0;
  for (let i = 0; i < count; i++) if (flyWith(q, air, randomStart(rng), rng).z > START_HEIGHT) gained++;
  return gained;
}
