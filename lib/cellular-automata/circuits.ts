import { gliderCells, sortOut, type Heading } from './gliders';
import { eaterFor, gliderOn, gunFor, pathOf, snarkFor, type Path, type Shape } from './parts';
import { Tiles } from './tiles';
import { fingerprint } from './universe';

/** What two gliders leave behind when they meet. */
export interface Meeting {
  /** Cells left when everything has flown away or settled, and gliders that fly off. */
  population: number;
  gliders: number;
  /** Generations until the rest repeats with period 1 or 2, or null if it had not by the end. */
  settles: number | null;
  kind: 'gone' | 'still' | 'gliders' | 'debris' | 'miss';
}
const CROSS = 60;
/** A down-right glider, and one from the right-hand side (from above) or head on, `aside` lanes over and `late` generations later. */
export function pair(headOn: boolean, aside: number, late: number): Shape {
  const second: Path = headOn ? { heading: 2, lane: aside, at: late } : { heading: 1, lane: aside, at: late };
  return [{ heading: 0 as Heading, lane: 0, at: 0 }, second].flatMap((p) => gliderCells(gliderOn(p, -CROSS)));
}
export function meet(headOn: boolean, aside: number, late: number, limit = 1200): Meeting {
  const life = new Tiles(pair(headOn, aside, late));
  if (life.population !== 10) return { population: 0, gliders: 0, settles: null, kind: 'miss' };
  life.step(CROSS * 2);
  const at = CROSS;
  const free = sortOut(life.cells());
  if (free.gliders.length === 2 && !free.rest.length) {
    const headings = free.gliders.map((g) => pathOf(g, at));
    if (headings.some((p) => p.heading === 0 && p.lane === 0 && p.at === 0) && headings.some((p) => p.heading === (headOn ? 2 : 1) && p.lane === aside && p.at === late)) return { population: 10, gliders: 2, settles: 0, kind: 'miss' };
  }
  let settles: number | null = null;
  let before = '';
  for (let t = 0; t < limit; t += 12) {
    const { gliders, rest } = sortOut(life.cells());
    const now = rest.map((c) => c.join()).sort().join(' ');
    if (now === before) {
      settles = Math.max(0, life.generation - 12 - CROSS);
      const population = rest.length;
      return { population: population + 5 * gliders.length, gliders: gliders.length, settles, kind: !population && !gliders.length ? 'gone' : !population ? 'gliders' : settles > 200 ? 'debris' : 'still' };
    }
    before = now;
    life.step(12);
  }
  return { population: life.population, gliders: 0, settles, kind: 'debris' };
}

/** What feeds a lane of the crossbar: nothing, a steady stream, or one of the inputs. */
export type Feed = 'off' | 'on' | 'A' | 'B';
export interface Crossbar {
  /** Lanes going down-right. */
  falling: Feed[];
  /** Lanes going down-left. */
  rising: Feed[];
}
const PITCH = 46;
/** Offset in time between the two streams, one that makes meeting gliders vanish for either parity of lane. */
const LAG = 2;
const fed = (f: Feed, a: number, b: number) => (f === 'on' ? 1 : f === 'A' ? a : f === 'B' ? b : 0);

/** What comes out at the ends of the lanes, by logic alone: where two gliders meet, both are gone. */
export function crossbarLogic(bar: Crossbar, a: number, b: number): { falling: number[]; rising: number[] } {
  const falling = bar.falling.map((f) => fed(f, a, b));
  const rising = bar.rising.map((f) => fed(f, a, b));
  // Down-right lane i meets down-left lane 0 first; down-left lane j meets the topmost, last, down-right lane first.
  for (let i = falling.length - 1; i >= 0; i--) {
    for (let j = 0; j < rising.length; j++) if (falling[i] && rising[j]) falling[i] = rising[j] = 0;
  }
  return { falling, rising };
}
/** The bits at the end of one lane for the inputs 00, 01, 10, 11. */
export const outputTable = (bar: Crossbar, side: 'falling' | 'rising', lane: number): string => [0, 1, 2, 3].map((k) => crossbarLogic(bar, k >> 1, k & 1)[side][lane]).join('');

export const crossbarPaths = (bar: Crossbar) => {
  const mid = (n: number) => (n - 1) / 2;
  const down = bar.falling.map((_, i): Path => {
    const lane = 2 * Math.round((PITCH * (i - mid(bar.falling.length))) / 2);
    return { heading: 0, lane, at: -2 * lane };
  });
  const left = bar.rising.map((_, j): Path => {
    const lane = 2 * Math.round((PITCH * (j - mid(bar.rising.length))) / 2);
    return { heading: 1, lane, at: 2 * lane + LAG };
  });
  return { down, left };
};
const FAR = 100;
/**
 * The crossbar as a Life pattern. Every lane has a Simkin gun at its start, if it is fed, and an eater at its end. The
 * streams are timed so that gliders which cross do so together, all over the board.
 */
export function crossbarCells(bar: Crossbar, a: number, b: number): Shape {
  const { down, left } = crossbarPaths(bar);
  const out: Shape = [];
  const reach = FAR + (PITCH * Math.max(bar.falling.length, bar.rising.length)) / 2;
  down.forEach((p, i) => {
    if (fed(bar.falling[i], a, b)) out.push(...gunFor('simkin', p, -reach - (i % 2 ? 60 : 0)));
    out.push(...eaterFor(0, p.lane, reach));
  });
  left.forEach((p, j) => {
    if (fed(bar.rising[j], a, b)) out.push(...gunFor('simkin', p, reach + (j % 2 ? 60 : 0), true));
    out.push(...eaterFor(1, p.lane, -reach));
  });
  return out;
}
/** Which lanes still carry gliders just before their eaters, read off the running pattern. */
export function readLamps(bar: Crossbar, cells: Shape, generation: number): { falling: number[]; rising: number[] } {
  const { down, left } = crossbarPaths(bar);
  const { gliders } = sortOut(cells);
  const inner = (PITCH * Math.max(bar.falling.length, bar.rising.length)) / 2 - 8;
  const on = (heading: Heading, lane: number) => (gliders.some((g) => {
    if (g.heading !== heading || pathOf(g, generation).lane !== lane) return false;
    const along = heading === 0 ? g.x + g.y : g.y - g.x;
    return along > inner;
  }) ? 1 : 0);
  return { falling: down.map((p) => on(0, p.lane)), rising: left.map((p) => on(1, p.lane)) };
}
/** Generations after which every lamp has settled. */
export const CROSSBAR_SETTLES = 1080;

/** Gates to aim for: the output for the inputs 00, 01, 10, 11. */
export const GATES: readonly { id: string; name: string; table: string; says: string }[] = [
  { id: 'not', name: 'NOT A', table: '1100', says: 'on exactly when A is off' },
  { id: 'and', name: 'A AND B', table: '0001', says: 'on when both are' },
  { id: 'or', name: 'A OR B', table: '0111', says: 'on when at least one is' },
  { id: 'nand', name: 'A NAND B', table: '1110', says: 'on unless both are' },
  { id: 'xor', name: 'A XOR B', table: '0110', says: 'on when exactly one is' },
];
/** Every way to feed a crossbar of the given size, for the hint and to prove that a gate can be built. */
export function wiringFor(table: string, m = 3, n = 3): { bar: Crossbar; side: 'falling' | 'rising'; lane: number } | null {
  const feeds: Feed[] = ['off', 'on', 'A', 'B'];
  let best: { bar: Crossbar; side: 'falling' | 'rising'; lane: number; used: number } | null = null;
  for (let k = 0; k < 4 ** (m + n); k++) {
    const all = Array.from({ length: m + n }, (_, i) => feeds[Math.floor(k / 4 ** i) % 4]);
    const used = all.filter((f) => f !== 'off').length;
    if (best && used >= best.used) continue;
    const bar = { falling: all.slice(0, m), rising: all.slice(m) };
    for (const side of ['falling', 'rising'] as const) for (let lane = 0; lane < bar[side].length; lane++) if ((!best || used < best.used) && outputTable(bar, side, lane) === table) best = { bar, side, lane, used };
  }
  return best;
}

/** Generations a Snark needs between two gliders. */
export const SNARK_RECOVERS = 43;
export interface MirrorLoop {
  period: number;
  gliders: number;
  /** Generations a glider takes to go round once. */
  round: number;
  cells: Shape;
  mirrors: { x: number; y: number }[];
}
/**
 * Gliders chasing one another round four Snarks: an oscillator of any period from 43 up. A trip round takes a multiple of
 * 8 generations, so as many gliders share it as are needed to make the period come out. Returns null below 43.
 */
export function mirrorLoop(period: number): MirrorLoop | null {
  if (period < SNARK_RECOVERS || !Number.isInteger(period)) return null;
  const share = period % 8 === 0 ? 1 : period % 4 === 0 ? 2 : period % 2 === 0 ? 4 : 8;
  let gliders = share;
  while (gliders * period < 240) gliders += share;
  // Short loops would have the mirrors touch, so try larger ones too.
  const round = gliders * period;
  const start: Path = { heading: 0, lane: 0, at: 0 };
  // A round trip takes 4 × (the two distances between opposite legs) + 8 generations; make them as equal as the grid allows.
  const both = (round - 8) / 4;
  for (let a = 30; a < 30 + both; a++) {
    const one = snarkFor(start, 1, a);
    for (const wobble of [0, 1, -1, 2, -2, 3, -3]) {
      const side = Math.round(both / 2) + wobble;
      const two = one && snarkFor(one.out, 2, -side);
      const three = two && snarkFor(two.out, 3, a - (both - side));
      const four = three && snarkFor(three.out, 0, 0);
      if (!four || four.out.at !== round) continue;
      const mirrors = [one, two, three, four];
      const walls = mirrors.flatMap((m) => m.cells);
      if (new Set(walls.map((c) => c.join())).size !== walls.length) continue;
      const life = new Tiles(walls);
      // Let the gliders in one after another, halfway along the first leg.
      const clock = one.x + one.y + four.x + four.y;
      for (let i = 0; i < gliders; i++) {
        for (const [x, y] of gliderCells(gliderOn({ ...start, at: life.generation - clock }, life.generation))) life.set(x, y, true);
        life.step(period);
      }
      const cells = life.cells();
      if (!cells.length) continue;
      const again = new Tiles(cells);
      again.step(period);
      if (fingerprint(again.cells()) === fingerprint(cells) && again.population > walls.length - 40) return { period, gliders, round, cells, mirrors: mirrors.map((m) => ({ x: m.x, y: m.y })) };
    }
  }
  return null;
}
