/**
 * The ripple-carry adder of circuits.ts, laid out as a small piece of a chip.
 *
 * Every gate becomes a static CMOS cell: a strip of p-type silicon and a strip of n-type silicon,
 * crossed by vertical gate lines. Wherever a gate line crosses a strip there is a transistor.
 * Four layers of metal then join the transistors into gates and the gates into the adder.
 * Column 0, the ones, is on the right, as when adding on paper, and carries travel left.
 *
 * Nothing here is drawn by hand: the shapes follow from the netlist, and the test reads the
 * circuit back out of the bare rectangles and makes it add.
 */
import { rippleCarryAdder } from './circuits';
import type { Circuit, Gate } from './logic';

/** From the silicon up. A contact joins what is below it to the first metal, a via joins two metals. */
export type Layer = 'well' | 'n' | 'p' | 'poly' | 'contact' | 'm1' | 'via1' | 'm2' | 'via2' | 'm3' | 'via3' | 'm4';

export interface Shape {
  layer: Layer;
  /** The signal it carries, or VDD or GND. Empty for silicon, which holds several. */
  net: string;
  x0: number; y0: number; x1: number; y1: number;
}
export interface Transistor {
  cell: string;
  type: 'n' | 'p';
  /** The signal that switches it */
  gate: string;
  x: number; y: number;
}
export interface Cell {
  id: string;
  kind: 'AND' | 'OR' | 'XOR';
  inputs: string[];
  /** Which binary place it works on, 0 for the ones */
  column: number;
  x0: number; y0: number; x1: number; y1: number;
}
/** A square of top metal where a number goes in or comes out */
interface Pad { id: string; x: number; y: number }

export interface AdderChip {
  /** One gate per signal in the picture, with the gates inside each cell written out */
  circuit: Circuit;
  shapes: Shape[];
  transistors: Transistor[];
  cells: Cell[];
  pads: Pad[];
  /** The picture repeats after this much in each direction, with the power rails joining up */
  width: number;
  height: number;
}

/** Simulator ticks that one gate takes. The stages inside a cell share them out. */
export const GATE_TICKS = 8;
export const PAD = 2.1; // half a side

const PITCH = 1.2; // from one gate line to the next
const [CUT, WIRE, SPOT] = [0.13, 0.19, 0.26]; // half widths: a contact, a wire, and a wire around a contact
// Heights within a row of cells
const N_STRIP = [1.5, 4.1] as const;
const P_STRIP = [9.6, 12.9] as const;
const [N_LOW, N_HIGH, P_LOW, P_HIGH] = [2.1, 3.5, 10.3, 12.2];
const JOG = 4.95;
const TRACK = [8.6, 7.7, 6.8, 5.9]; // four signals can run along a row between the strips
const [RAIL, SUPPLY] = [0.55, 14.4];
const ROWS = [18.2, 0]; // the upper row, for A and B, and the lower one, for the carry
const [BREAK, MARGIN] = [1.7, 2.6];
const COLUMN = 12 * PITCH + 3 * BREAK + MARGIN;
const LEFT = 10.5; // room beside the last column for its carry to come down
const PAD_ROWS = { A: 43, B: 37, S: -4.6 };

/** Write out what is inside each cell, keeping the time each gate takes */
function expand(source: Circuit): Circuit {
  const gates: Gate[] = [];
  for (const g of source.gates) {
    const half = GATE_TICKS / 2;
    if (g.kind === 'AND' || g.kind === 'OR') {
      gates.push({ id: `${g.id}_w`, kind: g.kind === 'AND' ? 'NAND' : 'NOR', inputs: g.inputs, delay: half });
      gates.push({ ...g, kind: 'NOT', inputs: [`${g.id}_w`], delay: GATE_TICKS - half });
    } else if (g.kind === 'XOR') {
      g.inputs.forEach((input, k) => gates.push({ id: `${g.id}_n${k}`, kind: 'NOT', inputs: [input], delay: half }));
      // The point half way up the pull-up network
      gates.push({ id: `${g.id}_m`, kind: 'NAND', inputs: g.inputs, delay: half });
      gates.push({ ...g, delay: GATE_TICKS });
    } else gates.push(g);
  }
  return { gates };
}

/** The adder, with nothing carried into the ones: that wire is tied to ground */
const grounded = (bits: number): Circuit => ({
  gates: rippleCarryAdder(bits).gates.map((g) => (g.id === 'Cin'
    ? { id: 'GND', kind: 'CONST0', inputs: [] }
    : { ...g, inputs: g.inputs.map((k) => (k === 'Cin' ? 'GND' : k)) })),
});

export function adderChip(bits: number): AdderChip {
  const source = grounded(bits);
  const gate = (id: string) => source.gates.find((g) => g.id === id)!;
  const shapes: Shape[] = [];
  const transistors: Transistor[] = [];
  const cells: Cell[] = [];
  const pads: Pad[] = [];
  const width = LEFT + bits * COLUMN + 5;
  const right = width / 2 - 5;

  const box = (layer: Layer, net: string, x0: number, y0: number, x1: number, y1: number) =>
    shapes.push({ layer, net, x0: Math.min(x0, x1), y0: Math.min(y0, y1), x1: Math.max(x0, x1), y1: Math.max(y0, y1) });
  const spot = (layer: Layer, net: string, x: number, y: number, r: number) => box(layer, net, x - r, y - r, x + r, y + r);
  const run = (layer: Layer, net: string, x0: number, y0: number, x1: number, y1: number, r = WIRE) =>
    box(layer, net, Math.min(x0, x1) - r, Math.min(y0, y1) - r, Math.max(x0, x1) + r, Math.max(y0, y1) + r);
  const metals: Layer[] = ['m1', 'm2', 'm3', 'm4'];
  const vias: Layer[] = ['via1', 'via2', 'via3'];
  /** Join two metals, with a little more metal around each via */
  const stack = (net: string, x: number, y: number, from: number, to: number) => {
    for (let k = from; k <= to; k++) {
      spot(metals[k - 1], net, x, y, SPOT);
      if (k < to) spot(vias[k - 1], net, x, y, CUT);
    }
  };

  /** One cell: where its strips, gate lines and first metal go. `flip` puts the first gate line on the right. */
  const cell = (id: string, x0: number, row: number, column: number, flip: boolean) => {
    const g = gate(id);
    const y = ROWS[row];
    const kind = g.kind as Cell['kind'];
    const span = kind === 'XOR' ? 6 * PITCH + BREAK : 3 * PITCH;
    const at = (p: number) => (flip ? x0 + span - p * PITCH : x0 + p * PITCH);
    cells.push({ id, kind, inputs: g.inputs, column, x0: x0 - 0.5, y0: y + N_STRIP[0], x1: x0 + span + 0.5, y1: y + P_STRIP[1] });
    /** A gate line half way between two places, joined to its signal's track */
    const line = (x: number, net: string, track: number) => {
      box('poly', net, x - 0.17, y + N_STRIP[0] - 0.4, x + 0.17, y + P_STRIP[1] + 0.4);
      spot('contact', net, x, y + TRACK[track], CUT);
      stack(net, x, y + TRACK[track], 1, 2);
      transistors.push({ cell: id, type: 'n', gate: net, x, y: y + (N_STRIP[0] + N_STRIP[1]) / 2 }, { cell: id, type: 'p', gate: net, x, y: y + (P_STRIP[0] + P_STRIP[1]) / 2 });
    };
    const strips = (a: number, b: number) => {
      const [lo, hi] = [Math.min(a, b) - 0.45, Math.max(a, b) + 0.45];
      box('n', '', lo, y + N_STRIP[0], hi, y + N_STRIP[1]);
      box('p', '', lo, y + P_STRIP[0], hi, y + P_STRIP[1]);
    };
    const touch = (net: string, x: number, ...ys: number[]) => ys.forEach((v) => { spot('contact', net, x, y + v, CUT); spot('m1', net, x, y + v, SPOT); });
    const up = (net: string, x: number, from: number, to: number) => run('m1', net, x, y + from, x, y + to);
    const along = (net: string, xa: number, xb: number, v: number) => run('m1', net, xa, y + v, xb, y + v);
    const supply = (x: number) => { touch('VDD', x, P_HIGH); up('VDD', x, P_HIGH, SUPPLY); };
    const ground = (x: number) => { touch('GND', x, N_LOW, N_HIGH); up('GND', x, 0, N_HIGH); };
    const track = (net: string, xa: number, xb: number, k: number) => run('m2', net, xa, y + TRACK[k], xb, y + TRACK[k]);
    /** A signal made here: joined to both strips, with the metal crossing between them */
    const inverter = (net: string, x: number) => { touch(net, x, N_LOW, N_HIGH, P_LOW, P_HIGH); up(net, x, N_LOW, P_HIGH); };

    const inner = `${id}_w`;
    if (kind !== 'XOR') {
      strips(at(0), at(3));
      line(at(0.5), g.inputs[0], 0);
      line(at(1.5), g.inputs[1], 1);
      line(at(2.5), inner, 2);
      supply(at(2));
      ground(at(2));
      if (kind === 'AND') supply(at(0)); else ground(at(0));
      // The two strips meet the inner signal one place apart, so its wire has to step across
      const [top, foot] = kind === 'AND' ? [at(1), at(0)] : [at(0), at(1)];
      touch(inner, top, P_LOW, P_HIGH);
      up(inner, top, JOG, P_HIGH);
      along(inner, top, foot, JOG);
      up(inner, foot, N_LOW, JOG);
      touch(inner, foot, N_LOW, N_HIGH);
      stack(inner, top, y + TRACK[2], 1, 2);
      track(inner, top, at(2.5), 2);
      inverter(id, at(3));
      return { a: at(0.5), b: at(1.5), out: at(3), y };
    }
    const [a, b] = g.inputs;
    const [na, nb, mid] = [`${id}_n0`, `${id}_n1`, `${id}_m`];
    // Two inverters, for the opposites of the inputs
    strips(at(0), at(2));
    line(at(0.5), a, 0);
    line(at(1.5), b, 1);
    supply(at(1));
    ground(at(1));
    inverter(na, at(0));
    inverter(nb, at(2));
    // Then one stage that pulls down when both inputs are 1 or both are 0
    const to = (p: number) => at(2 + p) + (flip ? -BREAK : BREAK);
    strips(to(0), to(4));
    line(to(0.5), a, 0);
    line(to(1.5), b, 1);
    line(to(2.5), nb, 3);
    line(to(3.5), na, 2);
    ground(to(0));
    ground(to(4));
    supply(to(1));
    touch(mid, to(0), P_LOW);
    along(mid, to(0), to(2), P_LOW);
    touch(mid, to(2), P_LOW, P_HIGH);
    up(mid, to(2), P_LOW, P_HIGH);
    along(mid, to(2), to(4), P_HIGH);
    touch(mid, to(4), P_HIGH);
    touch(id, to(3), P_LOW);
    up(id, to(3), JOG, P_LOW);
    along(id, to(3), to(2), JOG);
    up(id, to(2), N_LOW, JOG);
    touch(id, to(2), N_LOW, N_HIGH);
    track(a, at(0.5), to(0.5), 0);
    track(b, at(1.5), to(1.5), 1);
    stack(na, at(0), y + TRACK[2], 1, 2);
    track(na, at(0), to(3.5), 2);
    stack(nb, at(2), y + TRACK[3], 1, 2);
    track(nb, at(2), to(2.5), 3);
    return { a: at(0.5), b: at(1.5), out: to(3), y };
  };

  const pad = (id: string, net: string, x: number, y: number) => { spot('m4', net, x, y, PAD); pads.push({ id, x, y }); };
  const drop = (net: string, x: number, from: number, to: number) => run('m3', net, x, from, x, to);

  for (let i = 0; i < bits; i++) {
    const x = right - (i + 1) * COLUMN + MARGIN;
    const [A, B] = [`A${i}`, `B${i}`];
    const [p, s, g, t, c] = ['p', 's', 'g', 't', 'c'].map((k) => `fa${i}_${k}`);
    const carry = i ? `fa${i - 1}_c` : 'GND';
    const [middle, end] = [x + 3 * PITCH + BREAK, x + 6 * PITCH + 2 * BREAK];
    const sumGap = end + 2 * PITCH + BREAK / 2; // between the two halves of an exclusive or

    // Upper row: do A and B differ, and are they both 1?
    const xor = cell(p, end, 0, i, false);
    const and = cell(g, middle, 0, i, true);
    run('m2', A, and.a, and.y + TRACK[0], xor.a, and.y + TRACK[0]);
    run('m2', B, and.b, and.y + TRACK[1], xor.b, and.y + TRACK[1]);
    pad(B, B, sumGap, PAD_ROWS.B);
    stack(B, sumGap, PAD_ROWS.B, 3, 4);
    drop(B, sumGap, PAD_ROWS.B, xor.y + TRACK[1]);
    stack(B, sumGap, xor.y + TRACK[1], 2, 3);
    const aside = end - BREAK / 2;
    pad(A, A, sumGap, PAD_ROWS.A);
    run('m4', A, sumGap, PAD_ROWS.A, aside, PAD_ROWS.A, 0.3);
    stack(A, aside, PAD_ROWS.A, 3, 4);
    drop(A, aside, PAD_ROWS.A, xor.y + TRACK[0]);
    stack(A, aside, xor.y + TRACK[0], 2, 3);

    // Lower row: bring in the carry, and decide the sum and the next carry
    const sum = cell(s, end, 1, i, false);
    const pass = cell(t, middle, 1, i, true);
    const or = cell(c, x, 1, i, true);
    stack(p, xor.out, xor.y + TRACK[0], 1, 3);
    drop(p, xor.out, xor.y + TRACK[0], sum.y + TRACK[0]);
    stack(p, xor.out, sum.y + TRACK[0], 2, 3);
    run('m2', p, pass.a, sum.y + TRACK[0], xor.out, sum.y + TRACK[0]);
    run('m2', carry, pass.b, sum.y + TRACK[1], sum.b, sum.y + TRACK[1]);
    if (i === 0) {
      // Nothing is carried into the ones, so that input is tied to ground
      stack(carry, sumGap, sum.y + TRACK[1], 2, 3);
      drop(carry, sumGap, sum.y + TRACK[1], 0);
      stack(carry, sumGap, 0, 1, 3);
    }
    stack(g, and.out, and.y + TRACK[0], 1, 3);
    drop(g, and.out, and.y + TRACK[0], sum.y + TRACK[0]);
    stack(g, and.out, sum.y + TRACK[0], 2, 3);
    run('m2', g, and.out, sum.y + TRACK[0], or.a, sum.y + TRACK[0]);
    stack(t, pass.out, sum.y + TRACK[1], 1, 2);
    run('m2', t, pass.out, sum.y + TRACK[1], or.b, sum.y + TRACK[1]);
    // The answer comes down to its pad
    const down = sum.out + 1.5 * PITCH;
    stack(s, sum.out, sum.y + TRACK[1], 1, 2);
    run('m2', s, sum.out, sum.y + TRACK[1], down, sum.y + TRACK[1]);
    stack(s, down, sum.y + TRACK[1], 2, 3);
    drop(s, down, sum.y + TRACK[1], PAD_ROWS.S);
    stack(s, down, PAD_ROWS.S, 3, 4);
    pad(`S${i}`, s, down, PAD_ROWS.S);
    // The carry goes up to the top metal and crosses to the next column
    const to = i + 1 < bits ? sumGap - COLUMN : down - COLUMN;
    stack(c, or.out, sum.y + TRACK[1], 1, 4);
    run('m4', c, or.out, sum.y + TRACK[1], to, sum.y + TRACK[1], 0.36);
    if (i + 1 < bits) stack(c, to, sum.y + TRACK[1], 2, 4);
    else {
      stack(c, to, sum.y + TRACK[1], 3, 4);
      drop(c, to, sum.y + TRACK[1], PAD_ROWS.S);
      stack(c, to, PAD_ROWS.S, 3, 4);
      pad(`S${bits}`, c, to, PAD_ROWS.S);
    }
  }

  // Power: a rail along each side of each row, and two posts that join the rails
  ROWS.forEach((y) => {
    box('m1', 'GND', -width / 2, y - RAIL, width / 2, y + RAIL);
    box('m1', 'VDD', -width / 2, y + SUPPLY - RAIL, width / 2, y + SUPPLY + RAIL);
    box('well', '', -width / 2, y + P_STRIP[0] - 0.9, width / 2, y + SUPPLY + 1.1);
  });
  ([['VDD', width / 2 - 1.4, SUPPLY], ['GND', width / 2 - 3.2, 0]] as const).forEach(([net, x, y]) => {
    run('m3', net, x, y, x, ROWS[0] + y, 0.32);
    ROWS.forEach((r) => stack(net, x, r + y, 1, 3));
  });

  return { circuit: expand(source), shapes, transistors, cells, pads, width, height: 53.5 };
}

/** The signal on a pad: a sum is the output of the gate that makes it */
export const padNet = (id: string, bits: number) => (id === `S${bits}` ? `fa${bits - 1}_c` : id[0] === 'S' ? `fa${id.slice(1)}_s` : id);

/** How a signal reaches a shape: the point where it comes in, and how far along the wiring that is */
interface Arrival { x: number; y: number; far: number }

const JOINED: Partial<Record<Layer, Layer[]>> = {
  poly: ['contact'], contact: ['m1'], m1: ['via1'], via1: ['m2'], m2: ['via2'], via2: ['m3'], m3: ['via3'], via3: ['m4'],
};

/** Follow each signal from the transistors or the pad that make it, along its wiring, to every shape it reaches */
export function arrivals(chip: AdderChip): (Arrival | null)[] {
  const out: (Arrival | null)[] = chip.shapes.map(() => null);
  const byNet = new Map<string, number[]>();
  chip.shapes.forEach((s, i) => { if (s.net) byNet.set(s.net, [...(byNet.get(s.net) ?? []), i]); });
  const inputs = new Set(chip.circuit.gates.filter((g) => g.kind === 'INPUT').map((g) => g.id));
  const over = (a: Shape, b: Shape) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
  const silicon = chip.shapes.filter((s) => s.layer === 'n' || s.layer === 'p');
  for (const [net, ids] of byNet) {
    const waiting = new Set(ids);
    for (const i of ids) {
      const s = chip.shapes[i];
      const source = inputs.has(net) ? s.layer === 'm4' && s.x1 - s.x0 > 2 * PAD - 0.01 : s.layer === 'contact' && silicon.some((k) => over(k, s));
      if (source) out[i] = { x: (s.x0 + s.x1) / 2, y: (s.y0 + s.y1) / 2, far: 0 };
    }
    // Nearest first
    for (;;) {
      let i = -1;
      for (const k of waiting) if (out[k] && (i < 0 || out[k]!.far < out[i]!.far)) i = k;
      if (i < 0) break;
      waiting.delete(i);
      const [a, from] = [chip.shapes[i], out[i]!];
      for (const k of waiting) {
        const b = chip.shapes[k];
        if (!over(a, b) || !(a.layer === b.layer || JOINED[a.layer]?.includes(b.layer) || JOINED[b.layer]?.includes(a.layer))) continue;
        const [x, y] = [(Math.max(a.x0, b.x0) + Math.min(a.x1, b.x1)) / 2, (Math.max(a.y0, b.y0) + Math.min(a.y1, b.y1)) / 2];
        const far = from.far + Math.abs(x - from.x) + Math.abs(y - from.y);
        if (!out[k] || far < out[k]!.far) out[k] = { x, y, far };
      }
    }
  }
  return out;
}
