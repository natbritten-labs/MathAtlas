/**
 * Watching adders work in time: run a gate-level adder from one pair of operands to another with
 * every wire recorded, count how often each output changes before it settles (the glitches), and
 * measure settle time against width for ripple-carry and carry-lookahead adders.
 */
import { busValue, carryLookaheadAdder, readBus, rippleCarryAdder, bus } from './circuits';
import { LogicSim, circuitDepth, gateCount, type Circuit, type Logic, type WireEvent } from './logic';

export type Operands = [a: bigint, b: bigint, cin: 0 | 1];

export interface Transition {
  /** Every wire's changes, with time measured from when the new operands arrive (t = 0). */
  history: Map<string, WireEvent[]>;
  /** The value of every wire before the new operands arrive. */
  before: Map<string, Logic>;
  /** Time of the last output change. */
  settle: number;
  /** How many times each output (S0…, Cout) changed: more than once is a glitch. */
  changes: Record<string, number>;
  sum: bigint | null;
  carry: Logic;
}

const applyOps = (n: number, [a, b, cin]: Operands) => ({ ...busValue('A', n, a), ...busValue('B', n, b), Cin: cin as Logic });

/** Settle on `from`, then apply `to` all at once and record everything that follows. */
export function adderTransition(c: Circuit, n: number, from: Operands, to: Operands): Transition {
  const sim = new LogicSim(c, { record: true });
  sim.apply(applyOps(n, from));
  const before = new Map(sim.ids.map((id) => [id, sim.get(id)] as const));
  const t0 = sim.time + 1;
  for (const [id, v] of Object.entries(applyOps(n, to))) sim.set(id, v, t0);
  sim.run();
  const history = new Map<string, WireEvent[]>();
  sim.ids.forEach((id, k) => history.set(id, sim.history![k].filter((e) => e.time >= t0).map((e) => ({ time: e.time - t0, value: e.value }))));
  const outs = [...bus('S', n), 'Cout'];
  const changes: Record<string, number> = {};
  let settle = 0;
  for (const id of outs) {
    const h = history.get(id)!;
    changes[id] = h.length;
    for (const e of h) settle = Math.max(settle, e.time);
  }
  return { history, before, settle, changes, sum: readBus((id) => sim.get(id), 'S', n), carry: sim.get('Cout') };
}

/** A wire's value at time t of a transition. */
export function valueDuring(tr: Transition, id: string, t: number): Logic {
  let v = tr.before.get(id) ?? (2 as Logic);
  for (const e of tr.history.get(id) ?? []) {
    if (e.time > t) break;
    v = e.value;
  }
  return v;
}

export type AdderKind = 'ripple' | 'lookahead';

export const buildAdder = (kind: AdderKind, n: number) => (kind === 'ripple' ? rippleCarryAdder(n) : carryLookaheadAdder(n));

/**
 * The slowest case for a ripple-carry adder: A all ones, B zero, and the carry in rising, so the
 * carry has to travel through every bit.
 */
export const worstCase = (n: number): [Operands, Operands] => [
  [(BigInt(1) << BigInt(n)) - BigInt(1), BigInt(0), 0],
  [(BigInt(1) << BigInt(n)) - BigInt(1), BigInt(0), 1],
];

/** A small seeded generator (mulberry32), so random operands are the same on every load. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomOperands(n: number, rand: () => number): Operands {
  const word = () => {
    let v = BigInt(0);
    for (let i = 0; i < n; i++) if (rand() < 0.5) v |= BigInt(1) << BigInt(i);
    return v;
  };
  return [word(), word(), 0];
}

export interface SettlePoint {
  n: number;
  /** Settle time in gate delays for the worst case. */
  worst: number;
  /** The mean settle time over `samples` random operand changes (seeded). */
  typical: number;
  gates: number;
  depth: number;
}

/** Settle time, gate count and depth of an adder of each width. */
export function settleCurve(kind: AdderKind, widths: readonly number[], samples = 8, seed = 7): SettlePoint[] {
  return widths.map((n) => {
    const c = buildAdder(kind, n);
    const worst = adderTransition(c, n, ...worstCase(n)).settle;
    const rand = seeded(seed + n);
    let total = 0;
    let prev = randomOperands(n, rand);
    for (let k = 0; k < samples; k++) {
      const next = randomOperands(n, rand);
      total += adderTransition(c, n, prev, next).settle;
      prev = next;
    }
    return { n, worst, typical: samples ? total / samples : 0, gates: gateCount(c), depth: circuitDepth(c) ?? 0 };
  });
}
