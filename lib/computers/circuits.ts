/**
 * Standard circuits built gate by gate for the logic simulator (lib/computers/logic.ts): adders,
 * NAND-only constructions, multiplexers and decoders, latches and flip-flops, registers, counters
 * and shift registers. Multi-bit buses are named prefix0, prefix1, … with bit 0 least significant.
 */
import { LogicSim, type Circuit, type Gate, type GateKind, type Logic } from './logic';

export class CircuitBuilder {
  readonly gates: Gate[] = [];
  private counter = 0;
  constructor(private readonly prefix = 'g') {}

  private add(kind: GateKind, inputs: string[], id?: string, label?: string, delay?: number): string {
    const gid = id ?? `${this.prefix}${this.counter++}`;
    const g: Gate = { id: gid, kind, inputs };
    if (label !== undefined) g.label = label;
    if (delay !== undefined) g.delay = delay;
    this.gates.push(g);
    return gid;
  }
  input(id: string, label?: string) {
    return this.add('INPUT', [], id, label ?? id);
  }
  output(id: string, src: string, label?: string) {
    return this.add('OUTPUT', [src], id, label ?? id, 0);
  }
  const0(id?: string) {
    return this.add('CONST0', [], id);
  }
  const1(id?: string) {
    return this.add('CONST1', [], id);
  }
  gate(kind: GateKind, inputs: string[], id?: string, label?: string, delay?: number) {
    return this.add(kind, inputs, id, label, delay);
  }
  not = (a: string, id?: string) => this.add('NOT', [a], id);
  and = (a: string, b: string, id?: string) => this.add('AND', [a, b], id);
  or = (a: string, b: string, id?: string) => this.add('OR', [a, b], id);
  nand = (a: string, b: string, id?: string) => this.add('NAND', [a, b], id);
  nor = (a: string, b: string, id?: string) => this.add('NOR', [a, b], id);
  xor = (a: string, b: string, id?: string) => this.add('XOR', [a, b], id);
  dff = (d: string, clk: string, id?: string, label?: string) => this.add('DFF', [d, clk], id, label);
  build(): Circuit {
    return { gates: [...this.gates] };
  }
}

/** Names of an n-bit bus. */
export const bus = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => `${prefix}${i}`);

/** Input assignments that put the unsigned value v on an n-bit bus. */
export function busValue(prefix: string, n: number, v: number | bigint): Record<string, Logic> {
  const big = BigInt.asUintN(n, BigInt(v));
  const out: Record<string, Logic> = {};
  for (let i = 0; i < n; i++) out[`${prefix}${i}`] = Number((big >> BigInt(i)) & BigInt(1)) as Logic;
  return out;
}

/** Read an n-bit bus as an unsigned bigint, or null if any bit is X. */
export function readBus(get: (id: string) => Logic, prefix: string, n: number): bigint | null {
  let v = BigInt(0);
  for (let i = n - 1; i >= 0; i--) {
    const b = get(`${prefix}${i}`);
    if (b !== 0 && b !== 1) return null;
    v = (v << BigInt(1)) | BigInt(b);
  }
  return v;
}

// ── Adders ───────────────────────────────────────────────────────────────────

export function halfAdder(): Circuit {
  const b = new CircuitBuilder();
  b.input('A');
  b.input('B');
  const s = b.xor('A', 'B', 'xor');
  const c = b.and('A', 'B', 'and');
  b.output('S', s, 'Sum');
  b.output('C', c, 'Carry');
  return b.build();
}

/** Add a full adder to a builder; returns [sum, carry] wire ids. */
export function addFullAdder(b: CircuitBuilder, a: string, x: string, cin: string, tag: string): [string, string] {
  const p = b.xor(a, x, `${tag}p`);
  const s = b.xor(p, cin, `${tag}s`);
  const g = b.and(a, x, `${tag}g`);
  const t = b.and(p, cin, `${tag}t`);
  const c = b.or(g, t, `${tag}c`);
  return [s, c];
}

export function fullAdder(): Circuit {
  const b = new CircuitBuilder();
  b.input('A');
  b.input('B');
  b.input('Cin', 'Cin');
  const [s, c] = addFullAdder(b, 'A', 'B', 'Cin', 'f');
  b.output('S', s, 'Sum');
  b.output('Cout', c, 'Cout');
  return b.build();
}

/**
 * An n-bit ripple-carry adder: inputs A0…, B0…, Cin; outputs S0…, Cout. Each full adder waits
 * for the carry from the one below, so the worst-case delay grows linearly with n.
 */
export function rippleCarryAdder(n: number): Circuit {
  const b = new CircuitBuilder();
  bus('A', n).forEach((id) => b.input(id));
  bus('B', n).forEach((id) => b.input(id));
  b.input('Cin');
  let carry = 'Cin';
  for (let i = 0; i < n; i++) {
    const [s, c] = addFullAdder(b, `A${i}`, `B${i}`, carry, `fa${i}_`);
    b.output(`S${i}`, s);
    carry = c;
  }
  b.output('Cout', carry);
  return b.build();
}

/**
 * An n-bit parallel-prefix carry-lookahead adder (the Kogge–Stone form). Every bit computes
 * generate g = a·b and propagate p = a ⊕ b; then log₂ n rounds combine (g, p) pairs over
 * doubling spans, (g, p) ∘ (g′, p′) = (g + p·g′, p·p′), so every carry is known after a number of
 * gate delays that grows with log n instead of n.
 */
export function carryLookaheadAdder(n: number): Circuit {
  const b = new CircuitBuilder();
  bus('A', n).forEach((id) => b.input(id));
  bus('B', n).forEach((id) => b.input(id));
  b.input('Cin');
  // Position -1 is the carry in, as a generate with no propagate.
  let G: string[] = [];
  let P: (string | null)[] = [];
  const p0: string[] = [];
  for (let i = 0; i < n; i++) {
    G.push(b.and(`A${i}`, `B${i}`, `g${i}`));
    const p = b.xor(`A${i}`, `B${i}`, `p${i}`);
    P.push(p);
    p0.push(p);
  }
  // Fold the carry in to bit 0: G0 = g0 + p0·Cin.
  const t0 = b.and(p0[0], 'Cin', 'cin_t');
  G[0] = b.or(G[0], t0, 'G0_0');
  P[0] = null; // the span from bit 0 down to the carry in is now complete
  for (let span = 1, round = 1; span < n; span *= 2, round++) {
    const nextG = [...G];
    const nextP = [...P];
    for (let i = span; i < n; i++) {
      const pi = P[i];
      if (pi === null) continue; // already complete
      const t = b.and(pi, G[i - span], `r${round}t${i}`);
      nextG[i] = b.or(G[i], t, `r${round}G${i}`);
      nextP[i] = P[i - span] === null ? null : b.and(pi, P[i - span]!, `r${round}P${i}`);
    }
    G = nextG;
    P = nextP;
  }
  // Carry into bit i is G[i-1] (complete), into bit 0 is Cin.
  for (let i = 0; i < n; i++) {
    const cin = i === 0 ? 'Cin' : G[i - 1];
    b.output(`S${i}`, b.xor(p0[i], cin, `s${i}`));
  }
  b.output('Cout', G[n - 1]);
  return b.build();
}

/**
 * Drive an adder from one pair of operands to another and measure how long its outputs take to
 * settle: the time of the last change, after the new inputs are applied at time 0.
 */
export function adderSettleTime(c: Circuit, n: number, from: [bigint, bigint, 0 | 1], to: [bigint, bigint, 0 | 1]): { time: number; sum: bigint | null; carry: Logic } {
  const sim = new LogicSim(c, { record: true });
  sim.apply({ ...busValue('A', n, from[0]), ...busValue('B', n, from[1]), Cin: from[2] });
  const start = sim.time + 1;
  const applyAt = start;
  for (const [id, v] of Object.entries({ ...busValue('A', n, to[0]), ...busValue('B', n, to[1]), Cin: to[2] })) sim.set(id, v as Logic, applyAt);
  sim.run();
  let last = applyAt;
  const outs = [...bus('S', n), 'Cout'];
  for (const id of outs) {
    const h = sim.history![sim.ids.indexOf(id)];
    for (const e of h) if (e.time > last) last = e.time;
  }
  return { time: last - applyAt, sum: readBus((id) => sim.get(id), 'S', n), carry: sim.get('Cout') };
}

// ── NAND universality ────────────────────────────────────────────────────────

export type BasicGate = 'NOT' | 'AND' | 'OR' | 'NOR' | 'XOR' | 'XNOR';

/** Build `kind` from NAND gates only, inputs A (and B); output Y. */
export function nandOnly(kind: BasicGate): Circuit {
  const b = new CircuitBuilder('n');
  b.input('A');
  if (kind !== 'NOT') b.input('B');
  const notA = () => b.nand('A', 'A');
  const notB = () => b.nand('B', 'B');
  let y: string;
  switch (kind) {
    case 'NOT':
      y = notA();
      break;
    case 'AND': {
      const t = b.nand('A', 'B');
      y = b.nand(t, t);
      break;
    }
    case 'OR':
      y = b.nand(notA(), notB());
      break;
    case 'NOR': {
      const o = b.nand(notA(), notB());
      y = b.nand(o, o);
      break;
    }
    case 'XOR': {
      const t = b.nand('A', 'B');
      y = b.nand(b.nand('A', t), b.nand('B', t));
      break;
    }
    case 'XNOR': {
      const t = b.nand('A', 'B');
      const x = b.nand(b.nand('A', t), b.nand('B', t));
      y = b.nand(x, x);
      break;
    }
  }
  b.output('Y', y);
  return b.build();
}

/** The same gate as a single gate, for comparison. */
export function singleGate(kind: BasicGate): Circuit {
  const b = new CircuitBuilder();
  b.input('A');
  if (kind !== 'NOT') b.input('B');
  b.output('Y', b.gate(kind, kind === 'NOT' ? ['A'] : ['A', 'B'], 'G'));
  return b.build();
}

// ── Multiplexers and decoders ───────────────────────────────────────────────

/** A 2-to-1 multiplexer: Y = S ? I1 : I0. */
export function mux2(): Circuit {
  const b = new CircuitBuilder();
  b.input('I0');
  b.input('I1');
  b.input('S');
  const ns = b.not('S', 'ns');
  const a = b.and('I0', ns, 'a0');
  const c = b.and('I1', 'S', 'a1');
  b.output('Y', b.or(a, c, 'o'));
  return b.build();
}

/** A 4-to-1 multiplexer from a decoder and an OR: Y = I[S1 S0]. */
export function mux4(): Circuit {
  const b = new CircuitBuilder();
  bus('I', 4).forEach((id) => b.input(id));
  b.input('S0');
  b.input('S1');
  const n0 = b.not('S0', 'nS0');
  const n1 = b.not('S1', 'nS1');
  const sel = [
    [n1, n0],
    [n1, 'S0'],
    ['S1', n0],
    ['S1', 'S0'],
  ];
  const terms = sel.map(([x, y], i) => b.gate('AND', [`I${i}`, x, y], `t${i}`));
  b.output('Y', b.gate('OR', terms, 'o'));
  return b.build();
}

/** An n-to-2ⁿ decoder (n ≤ 4): exactly one output D_k is 1, k being the input number. */
export function decoder(n: number): Circuit {
  const b = new CircuitBuilder();
  const ins = bus('S', n);
  ins.forEach((id) => b.input(id));
  const nots = ins.map((id) => b.not(id, `n${id}`));
  for (let k = 0; k < 1 << n; k++) {
    const terms = ins.map((id, i) => ((k >> i) & 1 ? id : nots[i]));
    const g = n === 1 ? b.gate('BUF', terms, `d${k}`) : b.gate('AND', terms, `d${k}`);
    b.output(`D${k}`, g);
  }
  return b.build();
}

// ── Latches, flip-flops and registers ───────────────────────────────────────

/** An SR latch from two cross-coupled NOR gates: inputs S, R; outputs Q and Qn. */
export function srLatch(): Circuit {
  const b = new CircuitBuilder();
  b.input('S');
  b.input('R');
  b.gate('NOR', ['R', 'qn'], 'q');
  b.gate('NOR', ['S', 'q'], 'qn');
  b.output('Q', 'q');
  b.output('Qn', 'qn', 'Q̄');
  return b.build();
}

/** Add a gated D latch to a builder: transparent while `en` is 1. Returns the Q wire. */
export function addDLatch(b: CircuitBuilder, d: string, en: string, tag: string): string {
  const nd = b.not(d, `${tag}nd`);
  const s = b.and(d, en, `${tag}s`);
  const r = b.and(nd, en, `${tag}r`);
  b.gate('NOR', [r, `${tag}qn`], `${tag}q`);
  b.gate('NOR', [s, `${tag}q`], `${tag}qn`);
  return `${tag}q`;
}

/** A gated D latch: Q follows D while E is 1 and holds while E is 0. */
export function dLatch(): Circuit {
  const b = new CircuitBuilder();
  b.input('D');
  b.input('E');
  const q = addDLatch(b, 'D', 'E', 'l');
  b.output('Q', q);
  return b.build();
}

/**
 * A master–slave, rising-edge D flip-flop from two D latches: the master is open while the clock
 * is low, the slave while it is high, so Q takes D's value at the moment the clock rises.
 */
export function dFlipFlop(): Circuit {
  const b = new CircuitBuilder();
  b.input('D');
  b.input('CLK');
  const nclk = b.not('CLK', 'nclk');
  const m = addDLatch(b, 'D', nclk, 'm');
  const s = addDLatch(b, m, 'CLK', 's');
  b.output('Q', s);
  return b.build();
}

/** An n-bit register of DFF primitives with a load enable: on a rising edge, Q ← LD ? D : Q. */
export function register(n: number): Circuit {
  const b = new CircuitBuilder();
  bus('D', n).forEach((id) => b.input(id));
  b.input('LD');
  b.input('CLK');
  const nld = b.not('LD', 'nld');
  for (let i = 0; i < n; i++) {
    const keep = b.and(`q${i}`, nld, `k${i}`);
    const load = b.and(`D${i}`, 'LD', `l${i}`);
    const d = b.or(keep, load, `d${i}`);
    b.dff(d, 'CLK', `q${i}`);
    b.output(`Q${i}`, `q${i}`);
  }
  return b.build();
}

/**
 * An n-bit ripple counter: each flip-flop toggles (D = Q̄) and is clocked by the previous bit's Q̄,
 * so the count ripples up the chain, one clock-to-Q delay per bit.
 */
export function rippleCounter(n: number, delay = 2): Circuit {
  const b = new CircuitBuilder();
  b.input('CLK');
  let clk = 'CLK';
  for (let i = 0; i < n; i++) {
    b.gate('NOT', [`q${i}`], `nq${i}`, undefined, 1);
    b.gate('DFF', [`nq${i}`, clk], `q${i}`, undefined, delay);
    b.output(`Q${i}`, `q${i}`);
    clk = `nq${i}`;
  }
  return b.build();
}

/**
 * An n-bit synchronous counter: every flip-flop shares the clock, and bit i toggles when all the
 * bits below it are 1 (an AND chain), so all bits change together.
 */
export function synchronousCounter(n: number, delay = 2): Circuit {
  const b = new CircuitBuilder();
  b.input('CLK');
  let all = '';
  for (let i = 0; i < n; i++) {
    const d = i === 0 ? b.gate('NOT', ['q0'], 'd0') : b.xor(`q${i}`, all, `d${i}`);
    all = i === 0 ? 'q0' : b.and(all, `q${i}`, `all${i}`);
    b.gate('DFF', [d, 'CLK'], `q${i}`, undefined, delay);
    b.output(`Q${i}`, `q${i}`);
  }
  return b.build();
}

/** An n-bit shift register: on each rising edge, bit 0 takes IN and every bit i takes bit i − 1. */
export function shiftRegister(n: number): Circuit {
  const b = new CircuitBuilder();
  b.input('IN');
  b.input('CLK');
  for (let i = 0; i < n; i++) {
    b.dff(i === 0 ? 'IN' : `q${i - 1}`, 'CLK', `q${i}`);
    b.output(`Q${i}`, `q${i}`);
  }
  return b.build();
}

/** A ring of an odd number of inverters: it can never settle. */
export function ringOscillator(n = 3): Circuit {
  const b = new CircuitBuilder();
  b.input('EN');
  b.gate('NAND', ['EN', `r${n - 1}`], 'r0');
  for (let i = 1; i < n; i++) b.not(`r${i - 1}`, `r${i}`);
  b.output('Y', `r${n - 1}`);
  return b.build();
}

/**
 * Initialise every DFF and latch output in a fresh simulator to 0 by forcing their wires, so
 * sequential circuits start from a known state instead of X (as a reset line would).
 */
export function resetState(sim: LogicSim, ids: readonly string[]) {
  for (const id of ids) sim.set(id, 0);
}
