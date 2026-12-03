/**
 * Boolean functions as truth tables and Boolean circuits as lists of gates.
 *
 * A function of n inputs is stored as a bitmask with 2ⁿ bits: bit x holds
 * f(x), where x encodes the inputs with input 0 as the lowest bit. For n ≤ 5
 * this fits in one 32-bit integer, which makes whole truth tables as cheap to
 * combine as single bits.
 */

export type GateOp = 'AND' | 'OR' | 'NOT' | 'XOR' | 'NAND' | 'NOR';

export interface Gate {
  op: GateOp;
  /** Wire indices: 0 … n − 1 are the inputs, n + i is the output of gate i. */
  a: number;
  b?: number;
}

export interface Circuit {
  inputs: number;
  gates: Gate[];
  /** Wire carrying the answer; defaults to the last gate. */
  output?: number;
}

/** Mask with the low 2ⁿ bits set (n ≤ 5). */
export function fullMask(n: number): number {
  return n >= 5 ? 0xffffffff : (1 << (1 << n)) - 1;
}

/** Truth table of the i-th input variable among n. */
export function variableTable(i: number, n: number): number {
  let t = 0;
  for (let x = 0; x < 1 << n; x++) if ((x >> i) & 1) t |= 1 << x;
  return t >>> 0;
}

function applyGate(op: GateOp, a: number, b: number, mask: number): number {
  switch (op) {
    case 'AND':
      return (a & b) >>> 0;
    case 'OR':
      return (a | b) >>> 0;
    case 'XOR':
      return (a ^ b) >>> 0;
    case 'NOT':
      return (~a & mask) >>> 0;
    case 'NAND':
      return (~(a & b) & mask) >>> 0;
    case 'NOR':
      return (~(a | b) & mask) >>> 0;
  }
}

/** The truth table of every wire of a circuit. */
export function wireTables(c: Circuit): number[] {
  const mask = fullMask(c.inputs);
  const wires = Array.from({ length: c.inputs }, (_, i) => variableTable(i, c.inputs));
  for (const g of c.gates) wires.push(applyGate(g.op, wires[g.a], g.op === 'NOT' ? 0 : wires[g.b ?? g.a], mask));
  return wires;
}

/** The truth table computed by a circuit. */
export function truthTable(c: Circuit): number {
  const wires = wireTables(c);
  return wires[c.output ?? wires.length - 1];
}

/** Evaluate a circuit on one input, given as an array of bits. */
export function evaluate(c: Circuit, input: readonly (0 | 1 | boolean)[]): boolean {
  let x = 0;
  input.forEach((bit, i) => {
    if (bit) x |= 1 << i;
  });
  return ((truthTable(c) >>> x) & 1) === 1;
}

/** The longest path from an input to the output, counted in gates. */
export function depth(c: Circuit): number {
  const d = new Array<number>(c.inputs).fill(0);
  for (const g of c.gates) d.push(1 + Math.max(d[g.a], g.op === 'NOT' ? 0 : d[g.b ?? g.a]));
  return d[c.output ?? d.length - 1];
}

/** Truth table of a function given as code. */
function tableOf(n: number, f: (bits: number[]) => boolean | number): number {
  let t = 0;
  for (let x = 0; x < 1 << n; x++) {
    const bitsOfX = Array.from({ length: n }, (_, i) => (x >> i) & 1);
    if (f(bitsOfX)) t |= 1 << x;
  }
  return t >>> 0;
}

export const parityTable = (n: number) => tableOf(n, (b) => b.reduce((a, x) => a ^ x, 0));
export const majorityTable = (n: number) => tableOf(n, (b) => b.reduce((a, x) => a + x, 0) * 2 > n);
export const andTable = (n: number) => tableOf(n, (b) => b.every((x) => x === 1));
export const orTable = (n: number) => tableOf(n, (b) => b.some((x) => x === 1));

export interface MinimalCircuits {
  /** size.get(table) is the least number of gates computing that function. */
  size: Map<number, number>;
  /** How many functions need exactly s gates, indexed by s. */
  histogram: number[];
  /** The largest size needed by any function found. */
  maxSize: number;
  /** True if every function of n inputs was reached. */
  complete: boolean;
}

/**
 * The least number of two-input gates needed for every function of n inputs,
 * counting formulas — circuits where each gate's output is used once — over
 * the given gate set (NOT is free when `freeNot` is set, as is usual when
 * counting AND/OR gates). Found by combining all pairs of cheaper functions,
 * so it is exact for formula size. Practical for n ≤ 4.
 */
export function minimalFormulaSizes(
  n: number,
  ops: readonly GateOp[] = ['AND', 'OR'],
  freeNot = true,
  maxSize = 16,
): MinimalCircuits {
  const mask = fullMask(n);
  const total = 2 ** (1 << n);
  const size = new Map<number, number>();
  const bySize: number[][] = [[]];
  const add = (t: number, s: number) => {
    if (size.has(t)) return;
    size.set(t, s);
    (bySize[s] ??= []).push(t);
  };
  for (let i = 0; i < n; i++) {
    add(variableTable(i, n), 0);
    if (freeNot) add((~variableTable(i, n) & mask) >>> 0, 0);
  }
  add(0, 0);
  add(mask >>> 0, 0);
  const binary = ops.filter((op) => op !== 'NOT');
  for (let s = 1; s <= maxSize && size.size < total; s++) {
    bySize[s] = [];
    if (!freeNot && ops.includes('NOT')) {
      for (const t of bySize[s - 1]) add((~t & mask) >>> 0, s);
    }
    for (let i = 0; i <= s - 1 - i; i++) {
      const left = bySize[i];
      const right = bySize[s - 1 - i];
      for (const a of left) {
        for (const b of right) {
          for (const op of binary) {
            const t = applyGate(op, a, b, mask);
            add(t, s);
            if (freeNot) add((~t & mask) >>> 0, s);
          }
        }
      }
    }
  }
  const histogram: number[] = [];
  let max = 0;
  for (const s of size.values()) {
    histogram[s] = (histogram[s] ?? 0) + 1;
    max = Math.max(max, s);
  }
  for (let i = 0; i <= max; i++) histogram[i] ??= 0;
  return { size, histogram, maxSize: max, complete: size.size === total };
}
