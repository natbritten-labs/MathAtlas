/**
 * Sequential circuits for the Memory from Feedback and Sequential Circuits lessons, built on the
 * gate-level simulator (logic.ts) and the standard parts (circuits.ts): a D latch and a
 * master–slave flip-flop side by side, an accumulator whose clock can be run too fast, counters
 * measured for their transient wrong values, a traffic-light controller as a hardware state
 * machine, and shift registers.
 */
import { CircuitBuilder, addDLatch, addFullAdder, bus, busValue, readBus, resetState, rippleCounter, shiftRegister, synchronousCounter } from './circuits';
import { LogicSim, type Bit, type Circuit, type Logic, type WireEvent } from './logic';

/** The history of one wire, by id, from a recording simulator. */
export function historyOf(sim: LogicSim, id: string): readonly WireEvent[] {
  const k = sim.ids.indexOf(id);
  return k >= 0 && sim.history ? sim.history[k] : [];
}

// ── A latch against a flip-flop ──────────────────────────────────────────────

/**
 * A gated D latch (wire lq, transparent while CLK is 1) and a master–slave flip-flop (wire sq,
 * which takes D at the rising edge), sharing the inputs D and CLK.
 */
function latchAndFlipFlop(): Circuit {
  const b = new CircuitBuilder();
  b.input('D');
  b.input('CLK');
  addDLatch(b, 'D', 'CLK', 'l');
  const nclk = b.not('CLK', 'nclk');
  const m = addDLatch(b, 'D', nclk, 'm');
  addDLatch(b, m, 'CLK', 's');
  b.output('LQ', 'lq', 'latch Q');
  b.output('FQ', 'sq', 'flip-flop Q');
  return b.build();
}

/** Clock period for the latch and flip-flop comparison, in gate delays; D has four slots per period. */
export const LFF_PERIOD = 32;
export const LFF_SLOT = LFF_PERIOD / 4;

interface LatchFlipFlopRun {
  sim: LogicSim;
  end: number;
  /** Rising clock edges. */
  edges: number[];
  /** Times the latch's and the flip-flop's outputs changed (ignoring the first leaving X). */
  latchChanges: number[];
  flopChanges: number[];
  /** D's value just before each rising edge, and what the flip-flop then held. */
  captured: { edge: number; d: Logic; q: Logic }[];
}

/**
 * Drive D through `slots` (each LFF_SLOT long, starting half a slot in so D never changes exactly
 * at a clock edge) against a clock that starts low and rises at LFF_PERIOD / 2.
 */
export function runLatchFlipFlop(slots: readonly Bit[]): LatchFlipFlopRun {
  const sim = new LogicSim(latchAndFlipFlop(), { record: true });
  const half = LFF_PERIOD / 2;
  const end = LFF_SLOT * slots.length + half;
  sim.set('CLK', 0, 0);
  sim.set('D', slots[0] ?? 0, 0);
  const edges: number[] = [];
  for (let t = half, k = 0; t < end; t += half, k++) {
    sim.set('CLK', k % 2 === 0 ? 1 : 0, t);
    if (k % 2 === 0) edges.push(t);
  }
  slots.forEach((v, i) => sim.set('D', v, LFF_SLOT / 2 + LFF_SLOT * i));
  sim.run({ until: end, maxEvents: 50_000 });
  const changes = (id: string) => historyOf(sim, id).filter((e, i, h) => i > 0 && h[i - 1].value !== 2).map((e) => e.time);
  const at = (id: string, t: number) => {
    let v: Logic = 2;
    for (const e of historyOf(sim, id)) {
      if (e.time > t) break;
      v = e.value;
    }
    return v;
  };
  const captured = edges.map((edge) => ({ edge, d: at('D', edge - 1), q: at('sq', Math.min(end, edge + LFF_PERIOD / 2 - 1)) }));
  return { sim, end, edges, latchChanges: changes('lq'), flopChanges: changes('sq'), captured };
}

// ── An accumulator and its clock ─────────────────────────────────────────────

/** Clock-to-Q delay and setup time of the accumulator's flip-flops, in gate delays. */
export const CLOCK_TO_Q = 2;
export const SETUP = 2;

/**
 * An n-bit accumulator: a register of DFFs (q0…) whose inputs are the sums of a gate-level
 * ripple-carry adder adding the register to the inputs K0…; on every rising edge of CLK the
 * register takes q + K.
 */
function accumulator(n: number): Circuit {
  const b = new CircuitBuilder();
  bus('K', n).forEach((id) => b.input(id));
  b.input('CLK');
  let carry = b.const0('c0');
  for (let i = 0; i < n; i++) {
    const [s, c] = addFullAdder(b, `q${i}`, `K${i}`, carry, `fa${i}_`);
    b.gate('DFF', [s, 'CLK'], `q${i}`, undefined, CLOCK_TO_Q);
    b.output(`Q${i}`, `q${i}`);
    carry = c;
  }
  return b.build();
}

interface AccumulatorRun {
  sim: LogicSim;
  /** Time of the first rising edge; edge k is at start + k·period. */
  start: number;
  end: number;
  edges: number[];
  /** The register after each edge (null where any bit is X). */
  values: (number | null)[];
  /** What it should hold: k·K mod 2ⁿ. */
  expected: number[];
  /** First cycle (1-based) whose value is wrong or X, or null. */
  firstWrong: number | null;
  firstX: number | null;
}

/** Run the accumulator from 0 for `cycles` clock periods. With setup = 0 violations are not flagged. */
export function runAccumulator({ n = 8, addend, period, cycles, setup = SETUP }: { n?: number; addend: number; period: number; cycles: number; setup?: number }): AccumulatorRun {
  const p = Math.max(2, Math.round(period));
  const sim = new LogicSim(accumulator(n), { record: true, setup, maxRecord: 20_000 });
  resetState(sim, bus('q', n));
  sim.apply({ ...busValue('K', n, addend), CLK: 0 });
  const start = sim.time + p;
  const edges: number[] = [];
  for (let k = 0; k < cycles; k++) {
    const e = start + k * p;
    edges.push(e);
    sim.set('CLK', 1, e);
    sim.set('CLK', 0, e + Math.floor(p / 2));
  }
  const values: (number | null)[] = [];
  const expected: number[] = [];
  const mask = 2 ** n;
  let firstWrong: number | null = null;
  let firstX: number | null = null;
  for (let k = 0; k < cycles; k++) {
    sim.run({ until: edges[k] + p - 1, maxEvents: 200_000 });
    const v = readBus((id) => sim.get(id), 'q', n);
    const value = v === null ? null : Number(v);
    const want = ((k + 1) * addend) % mask;
    values.push(value);
    expected.push(want);
    if (firstWrong === null && value !== want) firstWrong = k + 1;
    if (firstX === null && value === null) firstX = k + 1;
  }
  return { sim, start, end: start + cycles * p, edges, values, expected, firstWrong, firstX };
}

/**
 * For each cycle, how long after the clock edge the adder's sum outputs stop changing (clock-to-Q
 * included), measured with a clock slow enough that every cycle finishes.
 */
export function settleTimes(n: number, addend: number, cycles: number): number[] {
  const slow = 8 * n + 40;
  const { sim, edges } = runAccumulator({ n, addend, period: slow, cycles, setup: 0 });
  const sums = bus('fa', n).map((_, i) => `fa${i}_s`);
  return edges.map((e) => {
    let last = e;
    for (const id of sums) for (const ev of historyOf(sim, id)) if (ev.time > e && ev.time < e + slow) last = Math.max(last, ev.time);
    return last - e;
  });
}

/** The shortest clock period at which every one of the given cycles meets the setup time. */
export const minimumPeriod = (settle: readonly number[], setup = SETUP) => Math.max(0, ...settle) + setup;

// ── Counters ────────────────────────────────────────────────────────────────

export type CounterKind = 'ripple' | 'synchronous';

interface CounterRun {
  sim: LogicSim;
  edges: number[];
  end: number;
  /** For each edge: the counts the outputs pass through after it, ending with the settled count. */
  transients: number[][];
  /** For each edge: gate delays until the count has settled. */
  settle: number[];
}

/** The count on Q0…Q(n−1) at time t, from the recorded histories (X reads as 0). */
function countAt(sim: LogicSim, n: number, t: number): number {
  let v = 0;
  for (let i = 0; i < n; i++) {
    let x = 0;
    for (const e of historyOf(sim, `q${i}`)) {
      if (e.time > t) break;
      x = e.value === 1 ? 1 : 0;
    }
    v |= x << i;
  }
  return v;
}

/** Clock an n-bit counter from 0 through `edges` rising edges and record what it shows after each. */
export function runCounter(kind: CounterKind, n: number, edgesCount: number, period = 8 * n + 8, ffDelay = 2): CounterRun {
  const c = kind === 'ripple' ? rippleCounter(n, ffDelay) : synchronousCounter(n, ffDelay);
  const sim = new LogicSim(c, { record: true, maxRecord: 20_000 });
  resetState(sim, bus('q', n));
  sim.apply({ CLK: 0 });
  const start = sim.time + period / 2;
  const edges: number[] = [];
  for (let k = 0; k < edgesCount; k++) {
    const e = start + k * period;
    edges.push(e);
    sim.set('CLK', 1, e);
    sim.set('CLK', 0, e + period / 2);
  }
  const end = start + edgesCount * period;
  sim.run({ until: end, maxEvents: 200_000 });
  const transients: number[][] = [];
  const settle: number[] = [];
  for (const e of edges) {
    const seq = [countAt(sim, n, e)];
    let last = e;
    for (let t = e + 1; t < e + period; t++) {
      const v = countAt(sim, n, t);
      if (v !== seq[seq.length - 1]) {
        seq.push(v);
        last = t;
      }
    }
    transients.push(seq);
    settle.push(last - e);
  }
  return { sim, edges, end, transients, settle };
}

// ── A traffic-light controller ───────────────────────────────────────────────

/**
 * A junction of a main road (north–south) and a side road (east–west). The state is two bits,
 * s1 s0, in a Gray code so each step changes one bit:
 *   00 main green → 01 main yellow → 11 side green → 10 side yellow → 00,
 * except that main green holds until a car waits on the side road (input C).
 * Next state: n1 = s0, n0 = ¬s1 ∧ (s0 ∨ C).
 */
const TRAFFIC_STATES = ['main green', 'main yellow', 'side yellow', 'side green'] as const;
/** State names indexed by the number s1 s0. */
export const trafficStateName = (s: number) => TRAFFIC_STATES[s & 3];

interface TrafficLamps {
  main: 'green' | 'yellow' | 'red';
  side: 'green' | 'yellow' | 'red';
}

/** The Moore outputs for a state s1 s0. */
export function trafficLamps(s: number): TrafficLamps {
  const s1 = (s >> 1) & 1;
  const s0 = s & 1;
  return {
    main: s1 ? 'red' : s0 ? 'yellow' : 'green',
    side: !s1 ? 'red' : s0 ? 'green' : 'yellow',
  };
}

/** The next-state function as arithmetic, for checking the circuit. */
export function trafficNext(s: number, car: Bit): number {
  const s1 = (s >> 1) & 1;
  const s0 = s & 1;
  const n1 = s0;
  const n0 = s1 ? 0 : s0 | car;
  return (n1 << 1) | n0;
}

/** The controller as gates and two DFFs: inputs C and CLK; state wires s0, s1; lamp outputs. */
function trafficController(): Circuit {
  const b = new CircuitBuilder();
  b.input('C', 'car');
  b.input('CLK');
  const ns1 = b.not('s1', 'ns1');
  const ns0 = b.not('s0', 'ns0');
  const or = b.or('s0', 'C', 'or');
  const n0 = b.and(ns1, or, 'n0');
  b.gate('BUF', ['s0'], 'n1');
  b.dff(n0, 'CLK', 's0', 's0');
  b.dff('n1', 'CLK', 's1', 's1');
  const mg = b.and(ns1, ns0, 'mg');
  const my = b.and(ns1, 's0', 'my');
  const sg = b.and('s1', 's0', 'sg');
  const sy = b.and('s1', ns0, 'sy');
  b.output('MG', mg, 'main G');
  b.output('MY', my, 'main Y');
  b.output('SG', sg, 'side G');
  b.output('SY', sy, 'side Y');
  return b.build();
}

/** A controller simulator reset to main green. */
export function trafficSim(): LogicSim {
  const sim = new LogicSim(trafficController());
  resetState(sim, ['s0', 's1']);
  sim.apply({ C: 0, CLK: 0 });
  return sim;
}

/** Pulse the clock of a simulator with a CLK input: rise, settle, fall, settle. */
export function clockPulse(sim: LogicSim, maxEvents = 50_000) {
  sim.set('CLK', 1);
  sim.run({ maxEvents });
  sim.set('CLK', 0);
  sim.run({ maxEvents });
}

/** The state number s1 s0 of a traffic simulator, or null while unknown. */
export function trafficState(sim: LogicSim): number | null {
  const s0 = sim.get('s0');
  const s1 = sim.get('s1');
  if (s0 === 2 || s1 === 2) return null;
  return (s1 << 1) | s0;
}

// ── Shift registers ─────────────────────────────────────────────────────────

/** A shift-register simulator cleared to zeros. */
export function shiftSim(n: number): LogicSim {
  const sim = new LogicSim(shiftRegister(n));
  resetState(sim, bus('q', n));
  sim.apply({ IN: 0, CLK: 0 });
  return sim;
}

/** Shift one bit in: set IN, then clock. */
export function shiftIn(sim: LogicSim, bit: Bit) {
  sim.set('IN', bit);
  sim.run();
  clockPulse(sim);
}

/** The register's bits, q0 first (the most recently shifted-in bit). */
export const shiftBits = (sim: LogicSim, n: number): Logic[] => bus('q', n).map((id) => sim.get(id));

/** The bits of a byte in the order a serial line sends them, least significant first. */
export const serialBits = (byte: number): Bit[] => Array.from({ length: 8 }, (_, i) => ((byte >> i) & 1) as Bit);

/**
 * The byte held by an 8-bit shift register after receiving bits least significant first: the
 * first bit sent has moved furthest, to q7, so q7 holds bit 0 and q0 holds bit 7.
 */
export function receivedByte(bits: readonly Logic[]): number | null {
  let v = 0;
  for (let i = 0; i < 8; i++) {
    const b = bits[7 - i];
    if (b !== 0 && b !== 1) return null;
    v |= b << i;
  }
  return v;
}
