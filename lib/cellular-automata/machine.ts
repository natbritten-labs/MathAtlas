import { gliderCells, sortOut, type Heading } from './gliders';
import { eaterFor, gliderOn, gunFor, pathOf, snarkFor, type Path, type Shape } from './parts';
import { Tiles } from './tiles';

/**
 * A machine made of gliders that runs Rule 110, designed for this module.
 *
 * Its memory is one stream from a Gosper gun, flying down-right along x = y: a glider every 30 generations, read in
 * groups of four, one group for each cell of the row. A full group is a 0. A glider that strikes the stream from the
 * side at the right moment takes out exactly four, and that gap is a 1.
 *
 * Four Simkin guns fire a glider at the stream every 120 generations, each at its own place in the group. If the group
 * is full the glider dies; through a gap it flies on. So each gun reads one cell without disturbing the others. The
 * four gliders are named after what they read: C and R (the cell and the one on its right) on one side of the stream,
 * L and D (the one on its left, and the cell again) on the other. Snarks lead them back to the start of the stream. On
 * the way C meets R and L meets D, and gliders that meet destroy each other. What strikes the stream is
 *   C without R,  R without C,  D without L,
 * so the new cell is 1 if exactly one of C and R is, or if C is and L is not. That is Rule 110.
 */
export const GROUP = 120;
const SLOT = 30;

interface Tap {
  name: 'C' | 'R' | 'L' | 'D';
  /** Lane on which the glider crosses the stream (x + y), and its place in the group of four. */
  lane: number;
  slot: number;
  /** When it crosses, after the glider it aims at: found by trying all thirty. */
  lag: number;
  /** Distance of its way back from the stream, and the lane on which it returns to strike. */
  out: number;
  back: number | null;
  /** The way it first flies: up-right (3) or down-left (1). */
  heading: Heading;
  gun: number;
}

/** Distances for a row of 16 cells; each further cell makes the way round 30 longer. */
const TAPS: readonly Tap[] = [
  { name: 'C', lane: 330, slot: 0, lag: 13, out: 100, back: -42, heading: 3, gun: 60 },
  { name: 'R', lane: 281, slot: 3, lag: 10, out: 177, back: 37, heading: 3, gun: 75 },
  { name: 'L', lane: 210, slot: 1, lag: 9, out: 140, back: null, heading: 1, gun: 60 },
  { name: 'D', lane: 173, slot: 2, lag: 4, out: 217, back: -73, heading: 1, gun: 75 },
];
const TAPE = -230;
const GUN = -330;
export const SMALLEST = 16;
export const LARGEST = 32;

export interface Part {
  kind: 'gosper' | 'simkin' | 'snark' | 'eater' | 'tape';
  label: string;
  x: number;
  y: number;
  cells: Shape;
}
export interface Machine {
  width: number;
  parts: Part[];
  cells: Shape;
  /** Generations for one trip round, which is one row. */
  row: number;
  /** Point of the stream where the state is read, as x = y, and when group 0 of the first row passes it. */
  probe: number;
  first: number;
}

const middle = (cells: Shape): [number, number] => [cells.reduce((s, c) => s + c[0], 0) / cells.length, cells.reduce((s, c) => s + c[1], 0) / cells.length];
const STREAM: Path = { heading: 0, lane: 0, at: 0 };

/** The machine without a tape, running, for each width. */
const bodies = new Map<number, { parts: readonly Part[]; cells: Shape }>();

/**
 * Builds the machine with `row` on its tape, waiting to be read in. The first cell has to be 0: before the first row the
 * memory holds zeros, and the machine writes the answer for (0, 0, row[0]) into the last cell of the row while it loads.
 */
export function buildMachine(row: readonly number[]): Machine {
  const width = row.length;
  if (width < SMALLEST || width > LARGEST) throw new Error(`The row must have ${SMALLEST} to ${LARGEST} cells`);
  if (row[0]) throw new Error('The first cell must be 0');
  if (!bodies.has(width)) bodies.set(width, buildBody(width));
  const body = bodies.get(width)!;
  const parts = [...body.parts];
  const settle = GROUP * 16;
  // The tape: a glider for every 1, aimed at the group of its cell.
  const strike = 2 * TAPE + 15;
  // The first group whose tape glider is still well clear of the stream.
  const start = Math.ceil((settle - strike) / GROUP) + 2;
  const tape: Shape = [];
  row.forEach((v, i) => {
    if (v) tape.push(...gliderCells(gliderOn({ heading: 1, lane: TAPE, at: strike + GROUP * (start + i) }, settle)));
  });
  if (tape.length) {
    const [x, y] = middle(tape);
    parts.push({ kind: 'tape', label: 'Tape', cells: tape, x, y });
  }
  const probe = 60;
  return { width, parts, cells: [...body.cells, ...tape], row: GROUP * width, probe, first: GROUP * start + 4 * probe - settle };
}

function buildBody(width: number): { parts: Part[]; cells: Shape } {
  const more = 30 * (width - 16);
  const parts: Part[] = [];
  const add = (kind: Part['kind'], label: string, cells: Shape) => {
    const [x, y] = middle(cells);
    parts.push({ kind, label, cells, x, y });
  };
  add('gosper', 'Memory gun', gunFor('gosper', STREAM, GUN));
  add('eater', 'End of the stream', eaterFor(0, 0, 400));
  for (const t of TAPS) {
    const away = t.heading === 3 ? 1 : -1;
    const start: Path = { heading: t.heading, lane: t.lane, at: 2 * t.lane + t.lag + SLOT * t.slot };
    add('simkin', `Reader ${t.name}`, gunFor('simkin', start, -away * t.gun));
    const first = snarkFor(start, 2, away * (t.out + more));
    if (!first) throw new Error('The lanes do not fit');
    add('snark', `Mirror for ${t.name}`, first.cells);
    if (t.back === null) {
      add('eater', `End for ${t.name}`, eaterFor(2, away * (t.out + more), 30));
      continue;
    }
    const second = snarkFor(first.out, t.heading === 3 ? 1 : 3, t.back);
    if (!second) throw new Error('The lanes do not fit');
    add('snark', `Second mirror for ${t.name}`, second.cells);
    add('eater', `Overflow for ${t.name}`, eaterFor(second.out.heading, t.back, -away * 30));
  }
  add('eater', 'Overflow of the tape', eaterFor(1, TAPE, -30));

  // The stream has to be there before the readers start, or they would read ones. After whole groups the clocks agree.
  const stream = new Tiles(parts.slice(0, 2).flatMap((p) => p.cells));
  stream.step(GROUP * 12);
  const life = new Tiles([...stream.cells(), ...parts.slice(2).flatMap((p) => p.cells)]);
  life.step(GROUP * 4);
  return { parts, cells: life.cells() };
}

/** What the machine computes: Rule 110 on a row wound into a spiral, where the cell after the last is the first of the next row. */
export function spiral110(row: readonly number[], rows: number): number[][] {
  const n = row.length;
  const x = [...row];
  // Before the first row the memory holds zeros, which the first cell reads on its left.
  for (let i = n; i < n * rows; i++) {
    const [l, c, r] = [i - n - 1 >= 0 ? x[i - n - 1] : 0, x[i - n], x[i - n + 1]];
    x.push((110 >> (4 * l + 2 * c + r)) & 1);
  }
  return Array.from({ length: rows }, (_, k) => x.slice(k * n, (k + 1) * n));
}

/** Reads the group that passes the probe about now: a gap is 1, a full or partly used group 0. */
export function readGroup(cells: readonly (readonly [number, number])[], generation: number, m: Machine, index: number): number | null {
  const centre = m.first + GROUP * index;
  const { gliders } = sortOut(cells as Shape);
  let seen = 0;
  for (const g of gliders) {
    if (g.heading !== 0) continue;
    const p = pathOf(g, generation);
    if (p.lane !== 0) continue;
    const k = (p.at + 4 * m.probe - centre) / SLOT;
    if (k >= -0.01 && k <= 3.01) seen++;
  }
  return seen > 0 ? 0 : 1;
}
