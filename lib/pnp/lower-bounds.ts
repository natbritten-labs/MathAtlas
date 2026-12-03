/**
 * Circuit lower bounds, in the small cases where everything can be computed.
 *
 *  - Shannon's counting argument: how many circuits there are with s gates,
 *    against how many functions there are to compute.
 *  - A census of exact minimal formula sizes that can be advanced in slices,
 *    so that all 65,536 functions of four inputs can be done in a browser.
 *  - Exact minimal circuits (gates may be reused) by exhaustive search, for
 *    the Circuit Golf targets.
 *  - Exact minimal DNFs, random restrictions and exact decision-tree depth,
 *    for the parity lower bound against shallow circuits.
 *
 * Truth tables of up to five inputs are bitmasks as in ./circuits; the DNF
 * and decision-tree code uses one byte per input row so that it can go past
 * five inputs.
 */

import { fullMask, variableTable, wireTables, type Circuit, type Gate } from './circuits';

// ---------------------------------------------------------------------------
// The counting argument
// ---------------------------------------------------------------------------

/** There are 16 functions of two bits, and a gate may be any of them. */
const BINARY_OPERATIONS = 16;

/** log₂ of the number of Boolean functions of n inputs, which is 2^(2ⁿ). */
export function log2FunctionCount(n: number): number {
  return 2 ** n;
}

/**
 * The number of ways to choose gate i (counting from 0) of a circuit on n
 * inputs: one of the 16 operations, applied to an unordered pair of earlier
 * wires (the n inputs and the i gates before it; the two may coincide).
 * Unordered pairs suffice because the 16 operations are closed under swapping
 * their arguments.
 */
export function gateChoices(n: number, i: number): number {
  const wires = n + i;
  return (BINARY_OPERATIONS * wires * (wires + 1)) / 2;
}

/**
 * log₂ of the number of circuits with exactly s gates on n inputs, written as
 * lists of gates with the last gate as the output. Every function computed
 * with at most s ≥ 1 gates is computed by one of these (pad with spare gates),
 * so this bounds the number of functions that s gates can reach.
 */
export function log2CircuitCount(n: number, s: number): number {
  let bits = 0;
  for (let i = 0; i < s; i++) bits += Math.log2(gateChoices(n, i));
  return bits;
}

/**
 * The largest s for which there are fewer circuits with s gates than
 * functions of n inputs. Some function of n inputs therefore needs more than
 * this many gates.
 */
export function countingCrossover(n: number): number {
  const target = log2FunctionCount(n);
  let bits = 0;
  let s = 0;
  for (;;) {
    bits += Math.log2(gateChoices(n, s));
    if (bits >= target) return s;
    s++;
  }
}

/** Apply one of the 16 binary operations (its truth table in four bits) to two truth tables. */
function applyBinary(op: number, a: number, b: number, mask: number): number {
  let t = 0;
  if (op & 1) t |= ~a & ~b;
  if (op & 2) t |= a & ~b;
  if (op & 4) t |= ~a & b;
  if (op & 8) t |= a & b;
  return (t & mask) >>> 0;
}

/**
 * Every circuit with exactly s gates on n inputs, by brute force: how many
 * gate lists there are, and the set of functions they compute. Only for tiny
 * cases (the count grows like the bound it checks).
 */
export function enumerateCircuits(n: number, s: number): { circuits: number; functions: Set<number> } {
  const mask = fullMask(n);
  const wires = Array.from({ length: n }, (_, i) => variableTable(i, n));
  const functions = new Set<number>();
  let circuits = 0;
  const place = (left: number) => {
    const w = wires.length;
    for (let b = 0; b < w; b++) {
      for (let a = 0; a <= b; a++) {
        for (let op = 0; op < BINARY_OPERATIONS; op++) {
          const t = applyBinary(op, wires[a], wires[b], mask);
          if (left === 1) {
            circuits++;
            functions.add(t);
          } else {
            wires.push(t);
            place(left - 1);
            wires.pop();
          }
        }
      }
    }
  };
  if (s >= 1) place(s);
  return { circuits, functions };
}

// ---------------------------------------------------------------------------
// The census of minimal formulas, in slices
// ---------------------------------------------------------------------------

const UNREACHED = 255;
const LEAF = 0;
const AND = 1;
const OR = 2;
const XOR = 3;

/**
 * The state of a search for the least formula size of every function of n
 * inputs (n ≤ 4): AND and OR gates, optionally XOR, with NOT free. A formula
 * uses each gate's output once; its size here is its number of gates.
 */
export interface Census {
  n: number;
  xor: boolean;
  /** 2^(2ⁿ), the number of functions. */
  total: number;
  /** size[table] is the least number of gates, or 255 if not reached yet. */
  size: Uint8Array;
  /** How the function was first built: 0 a leaf, 1 AND, 2 OR, 3 XOR of left and right. */
  kind: Uint8Array;
  left: Uint16Array;
  right: Uint16Array;
  /** The functions of each size, in the order they were found. */
  bySize: number[][];
  /** histogram[s] is how many functions need exactly s gates (so far, for the level in progress). */
  histogram: number[];
  found: number;
  /** The size currently being built. */
  level: number;
  split: number;
  cursor: number;
  /** Pairs of smaller functions combined so far. */
  work: number;
  /** True once every function has been reached. */
  done: boolean;
}

export function createCensus(n: number, xor = false): Census {
  if (n < 1 || n > 4) throw new Error('The census handles 1 to 4 inputs.');
  const total = 2 ** (1 << n);
  const mask = fullMask(n);
  const c: Census = {
    n,
    xor,
    total,
    size: new Uint8Array(total).fill(UNREACHED),
    kind: new Uint8Array(total),
    left: new Uint16Array(total),
    right: new Uint16Array(total),
    bySize: [[], []],
    histogram: [0],
    found: 0,
    level: 1,
    split: 0,
    cursor: 0,
    work: 0,
    done: false,
  };
  for (let i = 0; i < n; i++) {
    record(c, variableTable(i, n), 0, LEAF, 0, 0);
    record(c, (~variableTable(i, n) & mask) >>> 0, 0, LEAF, 0, 0);
  }
  record(c, 0, 0, LEAF, 0, 0);
  record(c, mask, 0, LEAF, 0, 0);
  c.done = c.found === c.total;
  return c;
}

function record(c: Census, t: number, s: number, kind: number, left: number, right: number) {
  if (c.size[t] !== UNREACHED) return;
  c.size[t] = s;
  c.kind[t] = kind;
  c.left[t] = left;
  c.right[t] = right;
  c.bySize[s].push(t);
  c.histogram[s] = (c.histogram[s] ?? 0) + 1;
  c.found++;
}

/**
 * Do about `maxPairs` pair combinations of work. Returns true while there is
 * more to do. A function of size s is an AND, OR (or XOR) of two functions
 * whose sizes add up to s − 1, so level s combines every such pair; because
 * each level is closed under complement, AND alone gives OR by De Morgan.
 */
export function advanceCensus(c: Census, maxPairs: number): boolean {
  const mask = fullMask(c.n);
  let budget = maxPairs;
  while (!c.done && budget > 0) {
    const s = c.level;
    const i = c.split;
    const j = s - 1 - i;
    if (i > j) {
      c.level++;
      c.split = 0;
      c.cursor = 0;
      c.bySize[c.level] = [];
      c.histogram[c.level - 1] ??= 0;
      continue;
    }
    const lefts = c.bySize[i];
    const rights = c.bySize[j];
    if (c.cursor >= lefts.length) {
      c.split++;
      c.cursor = 0;
      continue;
    }
    const a = lefts[c.cursor];
    const from = i === j ? c.cursor : 0;
    const size = c.size;
    for (let k = from; k < rights.length; k++) {
      const b = rights[k];
      const t = a & b;
      if (size[t] === UNREACHED) {
        record(c, t, s, AND, a, b);
        record(c, ~t & mask, s, OR, ~a & mask, ~b & mask);
      }
      if (c.xor) {
        const x = a ^ b;
        if (size[x] === UNREACHED) {
          record(c, x, s, XOR, a, b);
          record(c, ~x & mask, s, XOR, ~a & mask, b);
        }
      }
    }
    const pairs = rights.length - from + 1;
    budget -= pairs;
    c.work += pairs;
    c.cursor++;
    if (c.found === c.total) c.done = true;
  }
  return !c.done;
}

/** Run a census to the end in one go. Instant for n ≤ 3; a second or two for n = 4. */
export function runCensus(n: number, xor = false): Census {
  const c = createCensus(n, xor);
  while (advanceCensus(c, 1e7));
  return c;
}

/** The largest size any function reached so far needs. */
export function censusMaxSize(c: Census): number {
  let max = 0;
  c.histogram.forEach((count, s) => {
    if (count > 0) max = s;
  });
  return max;
}

/** How many functions need at most s gates, among those reached. */
export function censusAtMost(c: Census, s: number): number {
  let sum = 0;
  for (let k = 0; k <= s && k < c.histogram.length; k++) sum += c.histogram[k] ?? 0;
  return sum;
}

export type FormulaNode =
  | { op: 'CONST'; value: boolean }
  | { op: 'VAR'; index: number; negated: boolean }
  | { op: 'AND' | 'OR' | 'XOR'; left: FormulaNode; right: FormulaNode };

/** A smallest formula for a function the census has reached, or null if it has not. */
export function censusFormula(c: Census, table: number): FormulaNode | null {
  if (c.size[table] === UNREACHED) return null;
  const mask = fullMask(c.n);
  const kind = c.kind[table];
  if (kind === LEAF) {
    if (table === 0) return { op: 'CONST', value: false };
    if (table === mask) return { op: 'CONST', value: true };
    for (let i = 0; i < c.n; i++) {
      const v = variableTable(i, c.n);
      if (table === v) return { op: 'VAR', index: i, negated: false };
      if (table === ((~v & mask) >>> 0)) return { op: 'VAR', index: i, negated: true };
    }
  }
  const left = censusFormula(c, c.left[table]);
  const right = censusFormula(c, c.right[table]);
  if (!left || !right) return null;
  return { op: kind === AND ? 'AND' : kind === OR ? 'OR' : 'XOR', left, right };
}

/** The number of gates in a formula (NOT is free, so only the binary gates count). */
export function formulaGates(f: FormulaNode): number {
  return f.op === 'CONST' || f.op === 'VAR' ? 0 : 1 + formulaGates(f.left) + formulaGates(f.right);
}

/** The truth table a formula computes, as a bitmask over n inputs. */
export function formulaTable(f: FormulaNode, n: number): number {
  const mask = fullMask(n);
  switch (f.op) {
    case 'CONST':
      return f.value ? mask : 0;
    case 'VAR':
      return f.negated ? (~variableTable(f.index, n) & mask) >>> 0 : variableTable(f.index, n);
    case 'AND':
      return (formulaTable(f.left, n) & formulaTable(f.right, n)) >>> 0;
    case 'OR':
      return (formulaTable(f.left, n) | formulaTable(f.right, n)) >>> 0;
    case 'XOR':
      return (formulaTable(f.left, n) ^ formulaTable(f.right, n)) >>> 0;
  }
}

const SUBSCRIPT_DIGITS = '₀₁₂₃₄₅₆₇₈₉';
const SYMBOL = { AND: '∧', OR: '∨', XOR: '⊕' } as const;

/** x₁, x₂, …: variables are numbered from 1 when shown. */
export function variableName(index: number): string {
  return `x${String(index + 1)
    .split('')
    .map((d) => SUBSCRIPT_DIGITS[Number(d)])
    .join('')}`;
}

/** A formula as text, with brackets only where the operation changes. */
export function formatFormula(f: FormulaNode, parent?: string): string {
  if (f.op === 'CONST') return f.value ? '1' : '0';
  if (f.op === 'VAR') return `${f.negated ? '¬' : ''}${variableName(f.index)}`;
  const text = `${formatFormula(f.left, f.op)} ${SYMBOL[f.op]} ${formatFormula(f.right, f.op)}`;
  return parent && parent !== f.op ? `(${text})` : text;
}

// ---------------------------------------------------------------------------
// Circuit Golf: exact minimal circuits, with reuse
// ---------------------------------------------------------------------------

/** Which two-input gates count. NOT is free in both: it is drawn as a bubble on a gate's input. */
export type GolfBasis = 'and-or' | 'and-or-xor';

export interface GolfGate {
  op: 'AND' | 'OR' | 'XOR';
  /** Wires: 0 … n − 1 are the inputs, n + i is the output of gate i. */
  a: number;
  b: number;
  /** Whether each input passes through a NOT on the way in. */
  na: boolean;
  nb: boolean;
}

export interface GolfSolution {
  gates: GolfGate[];
  /** For each target, the wire that carries it. */
  outputs: number[];
}

/**
 * A golf circuit as an ordinary circuit with explicit NOT gates, and for each
 * golf wire the wire of the ordinary circuit that carries it.
 */
export function golfCircuit(n: number, gates: readonly GolfGate[]): { circuit: Circuit; wireOf: number[] } {
  const out: Gate[] = [];
  const wireOf = Array.from({ length: n }, (_, i) => i);
  const feed = (wire: number, negated: boolean) => {
    if (!negated) return wireOf[wire];
    out.push({ op: 'NOT', a: wireOf[wire] });
    return n + out.length - 1;
  };
  for (const g of gates) {
    const a = feed(g.a, g.na);
    const b = feed(g.b, g.nb);
    out.push({ op: g.op, a, b });
    wireOf.push(n + out.length - 1);
  }
  return { circuit: { inputs: n, gates: out }, wireOf };
}

/** The truth table on every wire of a golf circuit: the inputs, then one per gate. */
export function golfWireTables(n: number, gates: readonly GolfGate[]): number[] {
  const { circuit, wireOf } = golfCircuit(n, gates);
  const tables = wireTables(circuit);
  return wireOf.map((w) => tables[w]);
}

/** Does the function depend on input i? */
function dependsOn(table: number, i: number, n: number): boolean {
  const v = variableTable(i, n);
  return (((table & v) >>> (1 << i)) ^ (table & ~v)) >>> 0 !== 0;
}

/**
 * Search every circuit with at most `maxGates` gates for one that computes
 * all the targets at once (each on some wire, possibly negated, since NOT is
 * free). Returns a circuit, or null if there is none: the search is
 * exhaustive, so null is a proof. Targets must need at least one gate (not a
 * constant, an input or a negated input).
 *
 * Three facts about smallest circuits prune the search without losing any:
 * no two wires carry the same function or complementary ones; every gate that
 * is not itself a target feeds another gate; and two neighbouring gates that
 * do not feed one another can be listed in increasing order of truth table.
 */
export function findCircuit(
  n: number,
  targets: readonly number[],
  basis: GolfBasis,
  maxGates: number,
): GolfSolution | null {
  const mask = fullMask(n);
  const norm = (t: number) => (t & 1 ? (~t & mask) >>> 0 : t >>> 0);
  const wanted = new Uint8Array(mask + 1);
  for (const t of targets) wanted[norm(t)] = 1;
  const present = new Uint8Array(mask + 1);
  present[0] = 1;
  const wires: number[] = [];
  const uses: number[] = [];
  /** Wires that must feed some gate: relevant inputs and gates that are not targets. */
  const mustFeed: boolean[] = [];
  const gates: GolfGate[] = [];
  let missing = new Set(targets.map(norm)).size;
  let idle = 0;
  for (let i = 0; i < n; i++) {
    const v = variableTable(i, n);
    wires.push(v);
    uses.push(0);
    present[v] = 1;
    if (wanted[v]) missing--;
    const needed = !wanted[v] && targets.some((t) => dependsOn(t, i, n));
    mustFeed.push(needed);
    if (needed) idle++;
  }
  const withXor = basis === 'and-or-xor';

  const search = (prevNorm: number): boolean => {
    if (missing === 0) return true;
    const left = maxGates - gates.length;
    if (left < missing || idle > left + missing) return false;
    const w = wires.length;
    for (let b = 1; b < w; b++) {
      const usesPrev = gates.length > 0 && b === w - 1;
      for (let a = 0; a < b; a++) {
        for (let variant = 0; variant < (withXor ? 5 : 4); variant++) {
          const na = variant < 4 && (variant & 1) === 1;
          const nb = variant < 4 && (variant & 2) === 2;
          const A = na ? ~wires[a] & mask : wires[a];
          const B = nb ? ~wires[b] & mask : wires[b];
          const t = (variant === 4 ? A ^ B : A & B) >>> 0;
          const tn = norm(t);
          if (present[tn]) continue;
          if (gates.length > 0 && !usesPrev && tn < prevNorm) continue;
          const isTarget = wanted[tn] === 1;
          const freed = (mustFeed[a] && uses[a] === 0 ? 1 : 0) + (mustFeed[b] && uses[b] === 0 ? 1 : 0);
          present[tn] = 1;
          wires.push(t);
          uses.push(0);
          mustFeed.push(!isTarget);
          uses[a]++;
          uses[b]++;
          idle += (isTarget ? 0 : 1) - freed;
          if (isTarget) missing--;
          gates.push({ op: variant === 4 ? 'XOR' : 'AND', a, b, na, nb });
          if (search(tn)) return true;
          gates.pop();
          if (isTarget) missing++;
          idle -= (isTarget ? 0 : 1) - freed;
          uses[a]--;
          uses[b]--;
          mustFeed.pop();
          uses.pop();
          wires.pop();
          present[tn] = 0;
        }
      }
    }
    return false;
  };

  if (!search(0)) return null;
  return tidy(n, gates, targets);
}

/**
 * Give each target wire the right polarity, and prefer OR to an AND with both
 * inputs negated, by De Morgan: complementing a gate's output and negating
 * that wire wherever it is used changes nothing downstream.
 */
function tidy(n: number, found: readonly GolfGate[], targets: readonly number[]): GolfSolution {
  const mask = fullMask(n);
  const gates = found.map((g) => ({ ...g }));
  /** XOR ignores a pair of negations, so keep at most one, on the first input. */
  const settle = (gate: GolfGate) => {
    if (gate.op !== 'XOR') return;
    gate.na = gate.na !== gate.nb;
    gate.nb = false;
  };
  const complement = (index: number) => {
    const gate = gates[index];
    gate.na = !gate.na;
    if (gate.op === 'XOR') settle(gate);
    else {
      gate.op = gate.op === 'AND' ? 'OR' : 'AND';
      gate.nb = !gate.nb;
    }
    for (const later of gates.slice(index + 1)) {
      if (later.a === n + index) later.na = !later.na;
      if (later.b === n + index) later.nb = !later.nb;
    }
  };
  const outputs: number[] = [];
  for (let i = 0; i < gates.length; i++) {
    settle(gates[i]);
    const table = golfWireTables(n, gates)[n + i];
    const want = targets.find((t) => t === table || t === ((~table & mask) >>> 0));
    const untidy = gates[i].op === 'XOR' ? gates[i].na : gates[i].na && gates[i].nb;
    if (want !== undefined ? want !== table : untidy) complement(i);
  }
  const tables = golfWireTables(n, gates);
  for (const t of targets) outputs.push(tables.indexOf(t));
  return { gates, outputs };
}

/** The least number of gates computing all the targets, with a circuit that does it. */
export function optimalCircuit(
  n: number,
  targets: readonly number[],
  basis: GolfBasis,
  limit = 8,
): (GolfSolution & { par: number }) | null {
  for (let s = 0; s <= limit; s++) {
    const solution = findCircuit(n, targets, basis, s);
    if (solution) return { ...solution, par: s };
  }
  return null;
}

/** Does this golf circuit compute every target on the wires named? */
export function golfSolves(n: number, solution: GolfSolution, targets: readonly number[]): boolean {
  const tables = golfWireTables(n, solution.gates);
  return targets.every((t, k) => tables[solution.outputs[k]] === t);
}

export interface GolfTarget {
  id: string;
  name: string;
  /** Names of the inputs, input 0 first. */
  inputs: string[];
  outputs: Array<{ name: string; table: number }>;
  blurb: string;
  /** Proven optimum and a circuit achieving it, for each gate set. */
  best: Record<GolfBasis, GolfSolution & { par: number }>;
}

function tableFromBits(n: number, f: (bits: number[]) => boolean): number {
  let t = 0;
  for (let x = 0; x < 1 << n; x++) {
    if (f(Array.from({ length: n }, (_, i) => (x >> i) & 1))) t |= 1 << x;
  }
  return t >>> 0;
}

const sum = (bits: number[]) => bits.reduce((a, b) => a + b, 0);
const g = (op: GolfGate['op'], a: number, b: number, na = false, nb = false): GolfGate => ({ op, a, b, na, nb });

/**
 * The Circuit Golf targets. Each `best` entry was produced by `optimalCircuit`
 * and is checked against it in the tests: `par` is the exhaustive optimum.
 */
export const GOLF_TARGETS: GolfTarget[] = [
  {
    id: 'xor',
    name: 'XOR',
    inputs: ['a', 'b'],
    outputs: [{ name: 'a ⊕ b', table: tableFromBits(2, (b) => sum(b) === 1) }],
    blurb: 'True when exactly one of the two inputs is true.',
    best: {
      'and-or': { par: 3, gates: [g('AND', 0, 1), g('OR', 0, 1), g('AND', 2, 3, true, false)], outputs: [4] },
      'and-or-xor': { par: 1, gates: [g('XOR', 0, 1)], outputs: [2] },
    },
  },
  {
    id: 'majority',
    name: 'Majority',
    inputs: ['a', 'b', 'c'],
    outputs: [{ name: 'majority', table: tableFromBits(3, (b) => sum(b) >= 2) }],
    blurb: 'True when at least two of the three inputs are true.',
    best: {
      'and-or': { par: 4, gates: [g('AND', 0, 1), g('OR', 0, 1), g('OR', 2, 3), g('AND', 4, 5)], outputs: [6] },
      'and-or-xor': { par: 4, gates: [g('AND', 0, 1), g('OR', 0, 1), g('OR', 2, 3), g('AND', 4, 5)], outputs: [6] },
    },
  },
  {
    id: 'parity',
    name: 'Parity',
    inputs: ['a', 'b', 'c'],
    outputs: [{ name: 'a ⊕ b ⊕ c', table: tableFromBits(3, (b) => sum(b) % 2 === 1) }],
    blurb: 'True when an odd number of the three inputs are true.',
    best: {
      'and-or': {
        par: 6,
        gates: [
          g('AND', 0, 1),
          g('OR', 0, 1),
          g('AND', 3, 4, true, false),
          g('AND', 2, 5),
          g('OR', 2, 5),
          g('AND', 6, 7, true, false),
        ],
        outputs: [8],
      },
      'and-or-xor': { par: 2, gates: [g('XOR', 0, 1), g('XOR', 2, 3)], outputs: [4] },
    },
  },
  {
    id: 'adder',
    name: 'Full adder',
    inputs: ['a', 'b', 'c'],
    outputs: [
      { name: 'sum', table: tableFromBits(3, (b) => sum(b) % 2 === 1) },
      { name: 'carry', table: tableFromBits(3, (b) => sum(b) >= 2) },
    ],
    blurb: 'Add three bits: the sum bit is their parity and the carry bit is their majority. Two outputs, one circuit.',
    best: {
      'and-or': {
        par: 7,
        gates: [
          g('AND', 0, 1),
          g('OR', 0, 1),
          g('AND', 3, 4, true, false),
          g('AND', 2, 5),
          g('OR', 2, 5),
          g('AND', 6, 7, true, false),
          g('OR', 3, 6),
        ],
        outputs: [8, 9],
      },
      'and-or-xor': {
        par: 5,
        gates: [g('XOR', 0, 1), g('AND', 0, 1), g('XOR', 2, 3), g('AND', 2, 5, false, true), g('OR', 4, 6)],
        outputs: [5, 7],
      },
    },
  },
  {
    id: 'one',
    name: 'Exactly one',
    inputs: ['a', 'b', 'c'],
    outputs: [{ name: 'exactly one', table: tableFromBits(3, (b) => sum(b) === 1) }],
    blurb: 'True when exactly one of the three inputs is true.',
    best: {
      'and-or': {
        par: 6,
        gates: [
          g('AND', 0, 1),
          g('OR', 0, 1),
          g('OR', 2, 3),
          g('AND', 4, 5, false, true),
          g('AND', 2, 4, false, true),
          g('OR', 6, 7),
        ],
        outputs: [8],
      },
      'and-or-xor': { par: 4, gates: [g('AND', 0, 1), g('OR', 0, 1), g('OR', 2, 3), g('XOR', 4, 5)], outputs: [6] },
    },
  },
  {
    id: 'mux',
    name: 'Multiplexer',
    inputs: ['a', 'b', 's'],
    outputs: [{ name: 's ? b : a', table: tableFromBits(3, (b) => (b[2] ? b[1] === 1 : b[0] === 1)) }],
    blurb: 'A switch: the output copies a when s is 0 and copies b when s is 1.',
    best: {
      'and-or': { par: 3, gates: [g('AND', 0, 2, false, true), g('AND', 1, 2), g('OR', 3, 4)], outputs: [5] },
      'and-or-xor': { par: 3, gates: [g('XOR', 0, 1), g('AND', 2, 3), g('XOR', 0, 4)], outputs: [5] },
    },
  },
];

// ---------------------------------------------------------------------------
// Proved lower bounds for explicit functions
// ---------------------------------------------------------------------------

/**
 * The best proved lower bounds on the circuit size (full binary basis) of an
 * explicit function of n inputs, as a multiple of n, ignoring lower-order
 * terms.
 */
export const EXPLICIT_LOWER_BOUNDS = [
  { year: 1974, coefficient: 2, text: '2n', who: 'Schnorr' },
  { year: 1977, coefficient: 2.5, text: '2.5n', who: 'Paul; Stockmeyer' },
  { year: 1984, coefficient: 3, text: '3n', who: 'Blum' },
  { year: 2016, coefficient: 3 + 1 / 86, text: '(3 + 1/86)n', who: 'Find, Golovnev, Hirsch and Kulikov' },
  { year: 2022, coefficient: 3.1, text: '3.1n', who: 'Li and Yang' },
] as const;

/** The best proved coefficient as of a given year (0 before the first result). */
export function provedCoefficient(year: number): number {
  let best = 0;
  for (const bound of EXPLICIT_LOWER_BOUNDS) if (bound.year <= year) best = bound.coefficient;
  return best;
}

// ---------------------------------------------------------------------------
// Minimal DNFs
// ---------------------------------------------------------------------------

/** A truth table with one byte per input row; row x has input i in bit i of x. */
export type Rows = Uint8Array;

export function rowsOf(n: number, f: (x: number) => boolean | number): Rows {
  const rows = new Uint8Array(1 << n);
  for (let x = 0; x < rows.length; x++) rows[x] = f(x) ? 1 : 0;
  return rows;
}

export function popcount(x: number): number {
  let c = 0;
  for (let v = x >>> 0; v; v &= v - 1) c++;
  return c;
}

export const parityRows = (n: number) => rowsOf(n, (x) => popcount(x) & 1);
export const andRows = (n: number) => rowsOf(n, (x) => x === (1 << n) - 1);
export const orRows = (n: number) => rowsOf(n, (x) => x !== 0);
export const majorityRows = (n: number) => rowsOf(n, (x) => popcount(x) * 2 > n);

/** An AND of literals: the variables in `pos` must be 1 and those in `neg` must be 0. */
export interface Term {
  pos: number;
  neg: number;
}

export interface Dnf {
  n: number;
  terms: Term[];
}

export function termAccepts(term: Term, x: number): boolean {
  return (x & term.pos) === term.pos && (x & term.neg) === 0;
}

export function evalDnf(dnf: Dnf, x: number): boolean {
  return dnf.terms.some((t) => termAccepts(t, x));
}

/** Is the term an implicant: true only on rows where the function is true? */
function isImplicant(n: number, rows: Rows, term: Term): boolean {
  const care = term.pos | term.neg;
  const free = ~care & ((1 << n) - 1);
  // Walk the subsets of the free variables.
  for (let sub = free; ; sub = (sub - 1) & free) {
    if (!rows[term.pos | sub]) return false;
    if (sub === 0) return true;
  }
}

/** The prime implicants: implicants from which no literal can be dropped. */
export function primeImplicants(n: number, rows: Rows): Term[] {
  const primes: Term[] = [];
  const all = (1 << n) - 1;
  for (let care = 0; care <= all; care++) {
    for (let pos = care; ; pos = (pos - 1) & care) {
      const term = { pos, neg: care & ~pos };
      if (isImplicant(n, rows, term)) {
        let prime = true;
        for (let i = 0; i < n && prime; i++) {
          if (!((care >> i) & 1)) continue;
          const bit = 1 << i;
          if (isImplicant(n, rows, { pos: pos & ~bit, neg: term.neg & ~bit })) prime = false;
        }
        if (prime) primes.push(term);
      }
      if (pos === 0) break;
    }
  }
  return primes;
}

/**
 * A DNF for the function with the fewest possible terms, by exact search:
 * some smallest DNF uses only prime implicants, so this is the smallest set
 * of primes covering every true row (branch and bound). Meant for n ≤ 6.
 */
export function minimalDnf(n: number, rows: Rows): Dnf {
  const primes = primeImplicants(n, rows);
  const minterms: number[] = [];
  for (let x = 0; x < rows.length; x++) if (rows[x]) minterms.push(x);
  const covers = minterms.map((x) => primes.map((_, p) => p).filter((p) => termAccepts(primes[p], x)));
  const coveredBy = primes.map((term) => minterms.map((_, m) => m).filter((m) => termAccepts(term, minterms[m])));
  const largest = Math.max(1, ...coveredBy.map((c) => c.length));
  const depthOf = new Int32Array(minterms.length);
  let best: number[] | null = null;
  const chosen: number[] = [];
  let open = minterms.length;

  const solve = () => {
    if (open === 0) {
      if (!best || chosen.length < best.length) best = [...chosen];
      return;
    }
    if (best && chosen.length + Math.ceil(open / largest) >= best.length) return;
    // Branch on the uncovered row with the fewest primes that could cover it.
    let pick = -1;
    for (let m = 0; m < minterms.length; m++) {
      if (depthOf[m] === 0 && (pick < 0 || covers[m].length < covers[pick].length)) pick = m;
    }
    const gain = (p: number) => coveredBy[p].reduce((count, m) => count + (depthOf[m] === 0 ? 1 : 0), 0);
    const options = [...covers[pick]].sort((p, q) => gain(q) - gain(p));
    for (const p of options) {
      chosen.push(p);
      for (const m of coveredBy[p]) if (depthOf[m]++ === 0) open--;
      solve();
      for (const m of coveredBy[p]) if (--depthOf[m] === 0) open++;
      chosen.pop();
    }
  };
  solve();
  return { n, terms: (best ?? []).map((p) => primes[p]) };
}

// ---------------------------------------------------------------------------
// Random restrictions and decision trees
// ---------------------------------------------------------------------------

/** A partial assignment: the variables in `free` are left alone, the rest take their bit of `values`. */
export interface Restriction {
  n: number;
  free: number;
  values: number;
}

/** Leave each variable free with probability p; otherwise fix it to 0 or 1 by a fair coin. */
export function randomRestriction(n: number, p: number, rng: () => number): Restriction {
  let free = 0;
  let values = 0;
  for (let i = 0; i < n; i++) {
    if (rng() < p) free |= 1 << i;
    else if (rng() < 0.5) values |= 1 << i;
  }
  return { n, free, values };
}

/** A random DNF: m terms, each an AND of k distinct variables with random signs. */
export function randomKDnf(n: number, m: number, k: number, rng: () => number): Dnf {
  const terms: Term[] = [];
  for (let t = 0; t < m; t++) {
    let pos = 0;
    let neg = 0;
    while (popcount(pos | neg) < Math.min(k, n)) {
      const bit = 1 << Math.floor(rng() * n);
      if ((pos | neg) & bit) continue;
      if (rng() < 0.5) pos |= bit;
      else neg |= bit;
    }
    terms.push({ pos, neg });
  }
  return { n, terms };
}

/**
 * What a restriction does to one term. A fixed variable that contradicts a
 * literal kills the term; one that agrees with it removes the literal; a term
 * with no literals left is true, which makes the whole DNF true.
 */
export function restrictTerm(term: Term, r: Restriction): { fate: 'dead' | 'true' | 'alive'; term: Term } {
  const fixed = ~r.free;
  if ((term.pos & fixed & ~r.values) !== 0 || (term.neg & fixed & r.values) !== 0) {
    return { fate: 'dead', term: { pos: 0, neg: 0 } };
  }
  const rest = { pos: term.pos & r.free, neg: term.neg & r.free };
  return { fate: rest.pos | rest.neg ? 'alive' : 'true', term: rest };
}

/** The DNF after a restriction: a constant, or the surviving terms on the free variables. */
export function restrictDnf(dnf: Dnf, r: Restriction): { constant: boolean | null; dnf: Dnf } {
  const terms: Term[] = [];
  for (const term of dnf.terms) {
    const result = restrictTerm(term, r);
    if (result.fate === 'true') return { constant: true, dnf: { n: dnf.n, terms: [] } };
    if (result.fate === 'alive') terms.push(result.term);
  }
  return { constant: terms.length === 0 ? false : null, dnf: { n: dnf.n, terms } };
}

/**
 * Parity after a restriction is parity of the free variables, or its
 * complement: the fixed variables only contribute a constant.
 */
export function restrictParity(r: Restriction): { free: number; flipped: boolean } {
  const fixedOnes = r.values & ~r.free & ((1 << r.n) - 1);
  return { free: popcount(r.free & ((1 << r.n) - 1)), flipped: (popcount(fixedOnes) & 1) === 1 };
}

/** The most variables for which decision-tree depth is computed exactly. */
export const EXACT_DEPTH_LIMIT = 10;

/**
 * The exact decision-tree depth of a function of m variables: the fewest
 * queries, in the worst case, that an adaptive strategy needs to learn its
 * value. Dynamic programming over all 3ᵐ subcubes: a subcube on which the
 * function is constant costs 0; otherwise query the best variable and pay for
 * the worse of the two answers.
 */
export function decisionTreeDepth(m: number, rows: Rows): number {
  if (m > EXACT_DEPTH_LIMIT) throw new Error(`Exact depth is limited to ${EXACT_DEPTH_LIMIT} variables.`);
  const pow3 = [1];
  for (let i = 1; i <= m; i++) pow3.push(pow3[i - 1] * 3);
  const cubes = pow3[m];
  /** 0 or 1 if the function is constant on the subcube, 2 if not. */
  const kind = new Uint8Array(cubes);
  const depth = new Uint8Array(cubes);
  const digits = new Uint8Array(m);
  for (let c = 0; c < cubes; c++) {
    // Digit i of c in base 3: 0 or 1 if variable i is fixed, 2 if it is free.
    let firstFree = -1;
    let x = 0;
    for (let i = 0; i < m; i++) {
      if (digits[i] === 2) {
        if (firstFree < 0) firstFree = i;
      } else if (digits[i] === 1) x |= 1 << i;
    }
    if (firstFree < 0) {
      kind[c] = rows[x];
    } else {
      const k0 = kind[c - 2 * pow3[firstFree]];
      const k1 = kind[c - pow3[firstFree]];
      kind[c] = k0 === k1 ? k0 : 2;
      if (kind[c] === 2) {
        let best = 255;
        for (let i = firstFree; i < m; i++) {
          if (digits[i] !== 2) continue;
          const d = 1 + Math.max(depth[c - 2 * pow3[i]], depth[c - pow3[i]]);
          if (d < best) best = d;
        }
        depth[c] = best;
      }
    }
    for (let i = 0; i < m; i++) {
      if (digits[i] < 2) {
        digits[i]++;
        break;
      }
      digits[i] = 0;
    }
  }
  return depth[cubes - 1];
}

/**
 * The decision-tree depth of a DNF. Exact when at most EXACT_DEPTH_LIMIT
 * variables appear in it; beyond that, the number of variables that appear,
 * which is an upper bound.
 */
export function dnfDecisionDepth(dnf: Dnf): { depth: number; exact: boolean } {
  if (dnf.terms.some((t) => (t.pos | t.neg) === 0)) return { depth: 0, exact: true };
  let mentioned = 0;
  for (const t of dnf.terms) mentioned |= t.pos | t.neg;
  const vars: number[] = [];
  for (let i = 0; i < dnf.n; i++) if ((mentioned >> i) & 1) vars.push(i);
  if (vars.length > EXACT_DEPTH_LIMIT) return { depth: vars.length, exact: false };
  const compact = (mask: number) => vars.reduce((acc, v, i) => acc | (((mask >> v) & 1) << i), 0);
  const small: Dnf = { n: vars.length, terms: dnf.terms.map((t) => ({ pos: compact(t.pos), neg: compact(t.neg) })) };
  return { depth: decisionTreeDepth(vars.length, rowsOf(vars.length, (x) => evalDnf(small, x))), exact: true };
}

export interface RestrictionTrial {
  restriction: Restriction;
  /** Variables left free; also the decision-tree depth of restricted parity. */
  free: number;
  dnfDepth: number;
  exact: boolean;
}

/** Hit a DNF with one random restriction and measure what is left. */
export function restrictionTrial(dnf: Dnf, p: number, rng: () => number): RestrictionTrial {
  const restriction = randomRestriction(dnf.n, p, rng);
  const restricted = restrictDnf(dnf, restriction);
  const { depth, exact } = restricted.constant === null ? dnfDecisionDepth(restricted.dnf) : { depth: 0, exact: true };
  return { restriction, free: restrictParity(restriction).free, dnfDepth: depth, exact };
}

/** tail[t] is the fraction of the histogram's trials with depth at least t. */
export function tailFractions(histogram: readonly number[]): number[] {
  const total = histogram.reduce((a, b) => a + b, 0);
  const tail: number[] = [];
  let above = total;
  for (let t = 0; t < histogram.length; t++) {
    tail.push(total ? above / total : 0);
    above -= histogram[t];
  }
  return tail;
}

/**
 * Håstad's switching lemma: a DNF with terms of width at most k, under a
 * random restriction leaving each variable free with probability p, has
 * decision-tree depth at least t with probability at most (5pk)ᵗ.
 */
export function switchingBound(p: number, k: number, t: number): number {
  return Math.min(1, (5 * p * k) ** t);
}
