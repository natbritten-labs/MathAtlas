/**
 * An event-driven, gate-level logic simulator with propagation delay.
 *
 * A circuit is a list of gates. Each gate has one output (its own id names the wire it drives)
 * and reads the outputs of other gates. Values are three-valued: 0, 1 and X (unknown, the state
 * every wire starts in before anything has driven it). Every gate takes `delay` time units to
 * respond (transport delay), so a change ripples through a circuit one gate at a time, and
 * unequal path lengths produce real glitches.
 *
 * Feedback is allowed (latches and flip-flops are made of it). A circuit that never settles, such
 * as a ring of three inverters, is detected by an event budget and reported as oscillating rather
 * than simulated for ever.
 *
 * The DFF kind is a rising-edge D flip-flop primitive (inputs D, CLK) for larger sequential
 * circuits. It models a setup time: if D changed less than `setup` time units before the clock
 * edge, the flip-flop captures X, which is how the simulator shows a timing violation.
 */

export type Bit = 0 | 1;
/** 0, 1, or 2 for X (unknown). */
export type Logic = 0 | 1 | 2;
export const X: Logic = 2;

export type GateKind =
  | 'INPUT'
  | 'CONST0'
  | 'CONST1'
  | 'BUF'
  | 'NOT'
  | 'AND'
  | 'OR'
  | 'NAND'
  | 'NOR'
  | 'XOR'
  | 'XNOR'
  | 'OUTPUT'
  | 'DFF';

export interface Gate {
  id: string;
  kind: GateKind;
  /** Ids of the gates whose outputs feed this one, in pin order. */
  inputs: string[];
  /** Propagation delay in time units; defaults to the circuit's default (1). */
  delay?: number;
  /** Display name, e.g. "A" for an input or "Sum" for an output. */
  label?: string;
}

export interface Circuit {
  gates: Gate[];
}

/** How many inputs each kind takes: [min, max]. */
export const ARITY: Record<GateKind, [number, number]> = {
  INPUT: [0, 0],
  CONST0: [0, 0],
  CONST1: [0, 0],
  BUF: [1, 1],
  NOT: [1, 1],
  AND: [2, 8],
  OR: [2, 8],
  NAND: [2, 8],
  NOR: [2, 8],
  XOR: [2, 8],
  XNOR: [2, 8],
  OUTPUT: [1, 1],
  DFF: [2, 2],
};

/** The logic function of a combinational gate kind, three-valued. */
export function evalGate(kind: GateKind, ins: readonly Logic[]): Logic {
  switch (kind) {
    case 'CONST0':
      return 0;
    case 'CONST1':
      return 1;
    case 'BUF':
    case 'OUTPUT':
      return ins[0] ?? X;
    case 'NOT':
      return ins[0] === X || ins[0] === undefined ? X : ins[0] === 1 ? 0 : 1;
    case 'AND':
    case 'NAND': {
      let unknown = false;
      for (const v of ins) {
        if (v === 0) return kind === 'AND' ? 0 : 1;
        if (v !== 1) unknown = true;
      }
      if (unknown) return X;
      return kind === 'AND' ? 1 : 0;
    }
    case 'OR':
    case 'NOR': {
      let unknown = false;
      for (const v of ins) {
        if (v === 1) return kind === 'OR' ? 1 : 0;
        if (v !== 0) unknown = true;
      }
      if (unknown) return X;
      return kind === 'OR' ? 0 : 1;
    }
    case 'XOR':
    case 'XNOR': {
      let parity = 0;
      for (const v of ins) {
        if (v !== 0 && v !== 1) return X;
        parity ^= v;
      }
      return (kind === 'XOR' ? parity : 1 - parity) as Logic;
    }
    default:
      return X;
  }
}

/** Problems that make a circuit unusable: unknown wires, wrong input counts, duplicate ids. */
export function validateCircuit(c: Circuit): string | null {
  const ids = new Set<string>();
  for (const g of c.gates) {
    if (ids.has(g.id)) return `two gates are called ${g.id}`;
    ids.add(g.id);
  }
  for (const g of c.gates) {
    const [lo, hi] = ARITY[g.kind];
    if (g.inputs.length < lo || g.inputs.length > hi)
      return lo === hi ? `${g.label ?? g.id} (${g.kind}) needs ${lo} input${lo === 1 ? '' : 's'}` : `${g.label ?? g.id} (${g.kind}) needs ${lo} to ${hi} inputs`;
    for (const i of g.inputs) {
      if (!ids.has(i)) return `${g.label ?? g.id} reads ${i}, which does not exist`;
      if (c.gates.find((h) => h.id === i)?.kind === 'OUTPUT') return `${g.label ?? g.id} reads from an output lamp`;
    }
  }
  return null;
}

/**
 * The gates that lie on a feedback loop (a cycle through gate inputs), found with Tarjan's
 * strongly connected components. DFFs break loops, since their output changes only on a clock edge.
 */
export function feedbackGates(c: Circuit): Set<string> {
  const index = new Map<string, number>();
  c.gates.forEach((g, k) => index.set(g.id, k));
  const n = c.gates.length;
  const succ: number[][] = Array.from({ length: n }, () => []);
  c.gates.forEach((g, k) => {
    if (g.kind === 'DFF') return;
    for (const i of g.inputs) {
      const j = index.get(i);
      if (j !== undefined) succ[j].push(k);
    }
  });
  const order = new Int32Array(n).fill(-1);
  const low = new Int32Array(n);
  const onStack = new Uint8Array(n);
  const stack: number[] = [];
  const result = new Set<string>();
  let counter = 0;
  // Iterative Tarjan, so a huge circuit cannot overflow the call stack.
  for (let root = 0; root < n; root++) {
    if (order[root] >= 0) continue;
    const work: [number, number][] = [[root, 0]];
    order[root] = low[root] = counter++;
    stack.push(root);
    onStack[root] = 1;
    while (work.length) {
      const top = work[work.length - 1];
      const [v, i] = top;
      if (i < succ[v].length) {
        top[1]++;
        const w = succ[v][i];
        if (order[w] < 0) {
          order[w] = low[w] = counter++;
          stack.push(w);
          onStack[w] = 1;
          work.push([w, 0]);
        } else if (onStack[w]) low[v] = Math.min(low[v], order[w]);
      } else {
        work.pop();
        if (work.length) {
          const u = work[work.length - 1][0];
          low[u] = Math.min(low[u], low[v]);
        }
        if (low[v] === order[v]) {
          const comp: number[] = [];
          let w: number;
          do {
            w = stack.pop()!;
            onStack[w] = 0;
            comp.push(w);
          } while (w !== v);
          if (comp.length > 1 || succ[v].includes(v)) for (const k of comp) result.add(c.gates[k].id);
        }
      }
    }
  }
  return result;
}

/** One recorded change of a wire. */
export interface WireEvent {
  time: number;
  value: Logic;
}

export interface RunResult {
  /** True when no events remain. */
  settled: boolean;
  /** True when the event budget ran out with events still pending: the circuit oscillates (or is huge). */
  oscillating: boolean;
  /** Events processed in this run. */
  events: number;
  /** The simulator's time when the run stopped. */
  time: number;
  /** Gates that changed in the last stretch of the run when it oscillated. */
  toggling: string[];
}

interface Pending {
  gate: number;
  value: Logic;
}

/** A binary min-heap of distinct times. */
class TimeHeap {
  private a: number[] = [];
  get size() {
    return this.a.length;
  }
  peek() {
    return this.a[0];
  }
  push(t: number) {
    const a = this.a;
    a.push(t);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p] <= a[i]) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop(): number {
    const a = this.a;
    const top = a[0];
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && a[l] < a[m]) m = l;
        if (r < a.length && a[r] < a[m]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top;
  }
  clear() {
    this.a = [];
  }
}

export interface SimOptions {
  /** Delay for gates that do not set their own. Default 1. */
  defaultDelay?: number;
  /** DFF setup time. Default 0 (no check). */
  setup?: number;
  /** Record every change of every wire, for waveforms. Default false. */
  record?: boolean;
  /** Cap on recorded events per wire. Default 2000. */
  maxRecord?: number;
  /**
   * What every wire holds at power-up: X (default), or 0, as if every node started discharged.
   * With 0, every gate is evaluated once at time 0, so a loop with no stable state (an odd ring
   * of inverters) starts oscillating straight away instead of sitting at X.
   */
  initial?: Logic;
}

/**
 * The simulator. Construct it with a valid circuit (see validateCircuit), set inputs, and run.
 * Constants and inputs are driven at time 0; everything else starts at X.
 */
export class LogicSim {
  readonly circuit: Circuit;
  readonly ids: string[];
  readonly values: Uint8Array;
  time = 0;
  private readonly index = new Map<string, number>();
  private readonly kinds: GateKind[];
  private readonly inputsOf: number[][];
  private readonly fanout: number[][];
  private readonly delays: Int32Array;
  private readonly lastChange: Float64Array;
  /** The value each gate is scheduled to end up with, to drop redundant events. */
  private readonly projected: Uint8Array;
  private readonly queue = new Map<number, Pending[]>();
  private readonly times = new TimeHeap();
  private readonly setup: number;
  readonly history: WireEvent[][] | null;
  private readonly maxRecord: number;
  /** Total events since construction. */
  totalEvents = 0;

  constructor(circuit: Circuit, options: SimOptions = {}) {
    this.circuit = circuit;
    const n = circuit.gates.length;
    this.ids = circuit.gates.map((g) => g.id);
    circuit.gates.forEach((g, k) => this.index.set(g.id, k));
    this.kinds = circuit.gates.map((g) => g.kind);
    this.inputsOf = circuit.gates.map((g) => g.inputs.map((i) => this.index.get(i) ?? -1));
    this.fanout = Array.from({ length: n }, () => []);
    this.inputsOf.forEach((ins, k) => {
      for (const j of new Set(ins)) if (j >= 0) this.fanout[j].push(k);
    });
    const d = Math.max(1, Math.round(options.defaultDelay ?? 1));
    this.delays = Int32Array.from(circuit.gates, (g) => Math.max(0, Math.round(g.delay ?? d)));
    const initial = options.initial ?? X;
    this.values = new Uint8Array(n).fill(initial);
    this.projected = new Uint8Array(n).fill(initial);
    this.lastChange = new Float64Array(n).fill(-Infinity);
    this.setup = Math.max(0, options.setup ?? 0);
    this.maxRecord = options.maxRecord ?? 2000;
    this.history = options.record ? Array.from({ length: n }, () => []) : null;
    circuit.gates.forEach((g, k) => {
      if (g.kind === 'CONST0') this.schedule(k, 0, 0);
      else if (g.kind === 'CONST1') this.schedule(k, 1, 0);
      else if (initial !== X && g.kind !== 'INPUT' && g.kind !== 'DFF') {
        const v = evalGate(g.kind, this.inputsOf[k].map((j) => (j < 0 ? X : (this.values[j] as Logic))));
        this.schedule(k, v, this.delays[k]);
      }
    });
  }

  id(k: number) {
    return this.ids[k];
  }

  /** The current value of a wire by gate id (X if unknown id). */
  get(id: string): Logic {
    const k = this.index.get(id);
    return k === undefined ? X : (this.values[k] as Logic);
  }

  /** Schedule an input to change at `at` (default now). */
  set(id: string, value: Logic, at = this.time) {
    const k = this.index.get(id);
    if (k === undefined) return;
    this.schedule(k, value, Math.max(this.time, at), true);
  }

  /** Whether events are waiting. */
  get busy() {
    return this.times.size > 0;
  }

  /** The time of the next pending event, if any. */
  get nextTime(): number | undefined {
    return this.times.size ? this.times.peek() : undefined;
  }

  private schedule(k: number, value: Logic, at: number, force = false) {
    if (!force && this.projected[k] === value) return;
    this.projected[k] = value;
    let list = this.queue.get(at);
    if (!list) {
      list = [];
      this.queue.set(at, list);
      this.times.push(at);
    }
    list.push({ gate: k, value });
  }

  /**
   * Process events up to and including time `until`, or until `maxEvents` have been processed.
   * When the budget runs out with events pending, the circuit is reported as oscillating.
   */
  run({ until = Infinity, maxEvents = 100_000 }: { until?: number; maxEvents?: number } = {}): RunResult {
    let events = 0;
    const recent = new Map<number, number>();
    while (this.times.size && this.times.peek() <= until) {
      if (events >= maxEvents) {
        const toggling = [...recent.entries()].filter(([, c]) => c > 1).map(([k]) => this.ids[k]);
        return { settled: false, oscillating: true, events, time: this.time, toggling };
      }
      const t = this.times.pop();
      const list = this.queue.get(t)!;
      this.queue.delete(t);
      this.time = t;
      // Apply every change due now, remembering the values from just before.
      const before = new Map<number, Logic>();
      const changed = new Set<number>();
      for (const { gate, value } of list) {
        if (!before.has(gate)) before.set(gate, this.values[gate] as Logic);
        this.values[gate] = value;
        changed.add(gate);
      }
      const touched = new Set<number>();
      for (const g of changed) {
        if (this.values[g] === before.get(g)) continue;
        events++;
        this.totalEvents++;
        if (events > maxEvents / 2) recent.set(g, (recent.get(g) ?? 0) + 1);
        if (this.history) {
          const h = this.history[g];
          if (h.length < this.maxRecord) h.push({ time: t, value: this.values[g] as Logic });
        }
        for (const f of this.fanout[g]) touched.add(f);
      }
      for (const g of changed) if (this.values[g] !== before.get(g)) this.lastChange[g] = t;
      for (const f of touched) this.evaluate(f, before, t);
    }
    if (until !== Infinity && until > this.time) this.time = until;
    return { settled: this.times.size === 0, oscillating: false, events, time: this.time, toggling: [] };
  }

  private evaluate(k: number, before: Map<number, Logic>, t: number) {
    const kind = this.kinds[k];
    if (kind === 'INPUT' || kind === 'CONST0' || kind === 'CONST1') return;
    const ins = this.inputsOf[k];
    if (kind === 'DFF') {
      const [d, clk] = ins;
      const clkNow = this.values[clk];
      const clkBefore = before.has(clk) ? before.get(clk)! : clkNow;
      if (clkBefore === 0 && clkNow === 1) {
        // Sample D as it was just before the edge.
        const dValue = (before.has(d) ? before.get(d)! : this.values[d]) as Logic;
        const violated = this.setup > 0 && t - this.lastChange[d] < this.setup;
        this.schedule(k, violated ? X : dValue, t + this.delays[k]);
      } else if (clkNow === X && clkBefore !== X) this.schedule(k, X, t + this.delays[k]);
      return;
    }
    const vals = ins.map((j) => (j < 0 ? X : (this.values[j] as Logic)));
    this.schedule(k, evalGate(kind, vals), t + this.delays[k]);
  }

  /** Drive every input in `inputs` now and run until settled (or the budget runs out). */
  apply(inputs: Record<string, Logic>, maxEvents = 100_000): RunResult {
    for (const [id, v] of Object.entries(inputs)) this.set(id, v);
    return this.run({ maxEvents });
  }
}

/** Count of logic gates (not inputs, outputs or constants). */
export function gateCount(c: Circuit): number {
  return c.gates.filter((g) => !['INPUT', 'OUTPUT', 'CONST0', 'CONST1'].includes(g.kind)).length;
}

/**
 * The depth of an acyclic circuit: the most gates on any path from an input to an output
 * (inputs, outputs, buffers and constants count zero). Null if the circuit has a loop.
 */
export function circuitDepth(c: Circuit): number | null {
  if (feedbackGates(c).size > 0) return null;
  const byId = new Map(c.gates.map((g) => [g.id, g]));
  const memo = new Map<string, number>();
  const order = topologicalOrder(c);
  if (!order) return null;
  for (const id of order) {
    const g = byId.get(id)!;
    const own = ['INPUT', 'OUTPUT', 'CONST0', 'CONST1', 'BUF'].includes(g.kind) ? 0 : 1;
    memo.set(id, own + Math.max(0, ...g.inputs.map((i) => memo.get(i) ?? 0)));
  }
  return Math.max(0, ...c.gates.filter((g) => g.kind === 'OUTPUT').map((g) => memo.get(g.id) ?? 0));
}

/** Gates in an order where every gate comes after its inputs, or null if there is a loop. */
function topologicalOrder(c: Circuit): string[] | null {
  const indeg = new Map<string, number>();
  const out = new Map<string, string[]>();
  for (const g of c.gates) {
    indeg.set(g.id, 0);
    out.set(g.id, []);
  }
  for (const g of c.gates) {
    for (const i of g.inputs) {
      if (!out.has(i)) continue;
      out.get(i)!.push(g.id);
      indeg.set(g.id, indeg.get(g.id)! + 1);
    }
  }
  const queue = c.gates.filter((g) => indeg.get(g.id) === 0).map((g) => g.id);
  const order: string[] = [];
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i];
    order.push(id);
    for (const f of out.get(id)!) {
      indeg.set(f, indeg.get(f)! - 1);
      if (indeg.get(f) === 0) queue.push(f);
    }
  }
  return order.length === c.gates.length ? order : null;
}

/**
 * Evaluate an acyclic combinational circuit directly (no timing). Returns every wire's value.
 * Inputs missing from `inputs` are X.
 */
export function evaluate(c: Circuit, inputs: Record<string, Logic>): Map<string, Logic> {
  const order = topologicalOrder(c);
  const values = new Map<string, Logic>();
  if (!order) {
    // Fall back to simulation for circuits with feedback.
    const sim = new LogicSim(c);
    sim.apply(inputs, 20_000);
    c.gates.forEach((g) => values.set(g.id, sim.get(g.id)));
    return values;
  }
  const byId = new Map(c.gates.map((g) => [g.id, g]));
  for (const id of order) {
    const g = byId.get(id)!;
    if (g.kind === 'INPUT') values.set(id, inputs[id] ?? X);
    else if (g.kind === 'DFF') values.set(id, X);
    else values.set(id, evalGate(g.kind, g.inputs.map((i) => values.get(i) ?? X)));
  }
  return values;
}

/**
 * Whether the circuit has a stable state for these inputs: an assignment of 0s and 1s to the
 * gates on feedback loops under which every gate's output equals its function of its inputs. An
 * SR latch with both inputs off has two; a ring of three inverters has none. Brute force over the
 * loop gates, so null (unknown) when more than `maxLoopGates` gates are on loops.
 */
export function hasStableState(c: Circuit, inputs: Record<string, Logic>, maxLoopGates = 14): boolean | null {
  const loop = feedbackGates(c);
  if (loop.size === 0) return true;
  if (loop.size > maxLoopGates) return null;
  // With the loop gates treated as sources, the rest of the circuit is acyclic.
  const cut: Circuit = { gates: c.gates.map((g) => (loop.has(g.id) ? { ...g, inputs: [] } : g)) };
  const order = topologicalOrder(cut);
  if (!order) return null;
  const byId = new Map(c.gates.map((g) => [g.id, g]));
  const loopIds = [...loop];
  for (let a = 0; a < 1 << loopIds.length; a++) {
    const values = new Map<string, Logic>();
    loopIds.forEach((id, k) => values.set(id, ((a >> k) & 1) as Logic));
    for (const id of order) {
      if (loop.has(id)) continue;
      const g = byId.get(id)!;
      if (g.kind === 'INPUT') values.set(id, inputs[id] ?? X);
      else if (g.kind === 'DFF') values.set(id, X);
      else values.set(id, evalGate(g.kind, g.inputs.map((i) => values.get(i) ?? X)));
    }
    if (loopIds.every((id) => byId.get(id)!.kind !== 'DFF' && evalGate(byId.get(id)!.kind, byId.get(id)!.inputs.map((i) => values.get(i) ?? X)) === values.get(id))) return true;
  }
  return false;
}

/** Input and output gates in circuit order. */
const inputIds = (c: Circuit) => c.gates.filter((g) => g.kind === 'INPUT').map((g) => g.id);
const outputIds = (c: Circuit) => c.gates.filter((g) => g.kind === 'OUTPUT').map((g) => g.id);

export interface TruthRow {
  inputs: Bit[];
  outputs: Logic[];
}

/**
 * The truth table of a circuit over its INPUT gates (first input is the most significant bit of
 * the row number). Capped at `maxInputs` inputs; returns null above it.
 */
export function truthTable(c: Circuit, maxInputs = 8): TruthRow[] | null {
  const ins = inputIds(c);
  const outs = outputIds(c);
  if (ins.length > maxInputs) return null;
  const rows: TruthRow[] = [];
  for (let r = 0; r < 1 << ins.length; r++) {
    const bits = ins.map((_, k) => ((r >> (ins.length - 1 - k)) & 1) as Bit);
    const assign: Record<string, Logic> = {};
    ins.forEach((id, k) => (assign[id] = bits[k]));
    const v = evaluate(c, assign);
    rows.push({ inputs: bits, outputs: outs.map((o) => v.get(o) ?? X) });
  }
  return rows;
}

/** A readable name for a value. */
export const logicText = (v: Logic) => (v === X ? 'X' : String(v));

