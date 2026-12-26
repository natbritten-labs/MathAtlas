import { mulberry } from './random';

/** A ring road after Nagel and Schreckenberg (1992): one car per cell, whole-number speeds, everybody moves at once. */
export interface Road {
  length: number;
  top: number;
  /** Chance that a driver dawdles, from 0 to 1. */
  dawdle: number;
  /** Positions in driving order and the speeds that go with them. */
  at: Int32Array;
  speed: Int32Array;
  random: () => number;
  step: number;
  /** Cars that have passed the start line. */
  passed: number;
}
/** Metres in a cell and seconds in a step, as Nagel and Schreckenberg chose them. */
export const CELL_METRES = 7.5;

export function newRoad(length: number, cars: number, { top = 5, dawdle = 0.3, seed = 1, even = true } = {}): Road {
  const random = mulberry(seed);
  let at: number[];
  if (even) at = Array.from({ length: cars }, (_, i) => Math.floor((i * length) / cars));
  else {
    const all = Array.from({ length }, (_, i) => i);
    for (let i = 0; i < cars; i++) {
      const j = i + Math.floor(random() * (length - i));
      [all[i], all[j]] = [all[j], all[i]];
    }
    at = all.slice(0, cars).sort((a, b) => a - b);
  }
  return { length, top, dawdle, at: Int32Array.from(at), speed: new Int32Array(cars), random, step: 0, passed: 0 };
}
export function stepRoad(r: Road): void {
  const n = r.at.length;
  const gaps = r.at.map((x, i) => (n === 1 ? r.length : (r.at[(i + 1) % n] - x + r.length) % r.length) - 1);
  for (let i = 0; i < n; i++) {
    let v = Math.min(r.speed[i] + 1, r.top, gaps[i]);
    if (v > 0 && r.random() < r.dawdle) v--;
    r.speed[i] = v;
  }
  for (let i = 0; i < n; i++) {
    r.at[i] += r.speed[i];
    if (r.at[i] >= r.length) {
      r.at[i] -= r.length;
      r.passed++;
    }
  }
  r.step++;
}
export const meanSpeed = (r: Road): number => (r.at.length ? r.speed.reduce((a, b) => a + b, 0) / r.at.length : 0);
export const standing = (r: Road): number => r.speed.reduce((n, v) => n + (v ? 0 : 1), 0);
/** Cars per step past a point, averaged over the ring and over `steps` steps after a run-in. */
export function flow(length: number, density: number, { top = 5, dawdle = 0.3, seed = 1, runIn = 600, steps = 400 } = {}): number {
  const cars = Math.round(density * length);
  if (!cars) return 0;
  const r = newRoad(length, cars, { top, dawdle, seed, even: false });
  for (let i = 0; i < runIn; i++) stepRoad(r);
  let sum = 0;
  for (let i = 0; i < steps; i++) {
    stepRoad(r);
    sum += meanSpeed(r);
  }
  return ((sum / steps) * cars) / length;
}
/** Without dawdling the flow is known exactly: every car at top speed, or every gap being used. */
export const flowWithoutDawdling = (density: number, top: number): number => Math.min(density * top, 1 - density);

/* People leaving a room: a grid of places, a distance to the door on each, and quarrels when two want the same place. */

export interface Room {
  width: number;
  height: number;
  /** 0 free, 1 a person, 2 a wall or a pillar. */
  cells: Uint8Array;
  distance: Float64Array;
  doors: number[];
  /** Chance that nobody moves when several people want the same place, from 0 to 1. */
  push: number;
  random: () => number;
  step: number;
  left: number;
}
/** Steps from each square to the nearest door, going round walls, with 1.5 for a diagonal. */
function distances(width: number, height: number, cells: Uint8Array, doors: readonly number[]): Float64Array {
  const d = new Float64Array(width * height).fill(Infinity);
  for (const i of doors) d[i] = 0;
  for (let changed = true; changed; ) {
    changed = false;
    for (const back of [false, true]) {
      for (let k = 0; k < d.length; k++) {
        const i = back ? d.length - 1 - k : k;
        if (cells[i] === 2) continue;
        const [x, y] = [i % width, Math.floor(i / width)];
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const [a, b] = [x + dx, y + dy];
            if ((!dx && !dy) || a < 0 || b < 0 || a >= width || b >= height) continue;
            const c = d[b * width + a] + (dx && dy ? 1.5 : 1);
            if (c < d[i] - 1e-9) {
              d[i] = c;
              changed = true;
            }
          }
        }
      }
    }
  }
  return d;
}
export function newRoom(width: number, height: number, door: number, people: number, { push = 0, pillar = false, seed = 1 } = {}): Room {
  const random = mulberry(seed);
  const cells = new Uint8Array(width * height);
  const doors: number[] = [];
  const first = Math.floor((height - door) / 2);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (!x || !y || x === width - 1 || y === height - 1) cells[y * width + x] = 2;
  for (let k = 0; k < door; k++) {
    const i = (first + k) * width + width - 1;
    cells[i] = 0;
    doors.push(i);
  }
  if (pillar) for (let y = 0; y < 3; y++) cells[(Math.floor(height / 2) - 1 + y) * width + width - 5] = 2;
  const free = [...cells.keys()].filter((i) => !cells[i] && i % width < width - 8);
  for (let k = 0; k < Math.min(people, free.length); k++) {
    const j = k + Math.floor(random() * (free.length - k));
    [free[k], free[j]] = [free[j], free[k]];
    cells[free[k]] = 1;
  }
  return { width, height, cells, distance: distances(width, height, cells, doors), doors, push, random, step: 0, left: 0 };
}
/** Everybody picks the free neighbouring square nearest to the door. Where several want one square, one gets it, or nobody. */
export function stepRoom(r: Room): void {
  const { width, cells, distance, random } = r;
  for (const i of r.doors) if (cells[i] === 1) {
    cells[i] = 0;
    r.left++;
  }
  const wants = new Map<number, number[]>();
  for (let i = 0; i < cells.length; i++) {
    if (cells[i] !== 1) continue;
    let best = distance[i];
    let to: number[] = [];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const j = i + dy * width + dx;
        if (j < 0 || j >= cells.length || cells[j] || !(distance[j] <= best)) continue;
        if (distance[j] < best) to = [];
        best = distance[j];
        if (best < distance[i]) to.push(j);
      }
    }
    if (to.length) {
      const j = to[Math.floor(random() * to.length)];
      wants.set(j, [...(wants.get(j) ?? []), i]);
    }
  }
  for (const [j, who] of wants) {
    if (who.length > 1 && random() < r.push) continue;
    cells[who[Math.floor(random() * who.length)]] = 0;
    cells[j] = 1;
  }
  r.step++;
}
export const peopleIn = (r: Room): number => r.cells.reduce((n, v) => n + (v === 1 ? 1 : 0), 0);
/** Steps until the room is empty, or null if that takes more than `limit`. */
export function emptying(room: Room, limit = 5000): number | null {
  while (peopleIn(room)) {
    if (room.step >= limit) return null;
    stepRoom(room);
  }
  return room.step;
}
