/**
 * Drawing Karnaugh map groups, and the cost of a multi-output sum-of-products circuit (the
 * seven-segment decoder) with shared inverters and shared product terms. Built on boolean.ts.
 */
import { covers, kmapLayout, literalCount, type Implicant } from './boolean';

/** A rectangle of cells, inclusive. A group that wraps round an edge is drawn as several pieces. */
export interface Piece {
  r0: number;
  r1: number;
  c0: number;
  c1: number;
  /** Which sides continue round the edge of the map (drawn open). */
  open: { top: boolean; bottom: boolean; left: boolean; right: boolean };
}

/** Maximal runs of consecutive indices in a sorted list. */
function runs(ix: number[]): [number, number][] {
  const out: [number, number][] = [];
  for (const i of ix) {
    const last = out[out.length - 1];
    if (last && last[1] === i - 1) last[1] = i;
    else out.push([i, i]);
  }
  return out;
}

/**
 * The pieces of the K-map covered by an implicant over n variables (2–4). Because the row and
 * column variables are separate, the covered cells are all (row, column) pairs from a set of rows
 * and a set of columns; each set is one run, or two runs that meet round the edge.
 */
export function kmapGroups(imp: Implicant, n: number): Piece[] {
  const { cells } = kmapLayout(n);
  const R = cells.length;
  const C = cells[0].length;
  const rows = Array.from({ length: R }, (_, r) => r).filter((r) => cells[r].some((m) => covers(imp, m)));
  const cols = Array.from({ length: C }, (_, c) => c).filter((c) => cells.some((row) => covers(imp, row[c])));
  const rr = runs(rows);
  const cc = runs(cols);
  const wrapR = rr.length === 2;
  const wrapC = cc.length === 2;
  const pieces: Piece[] = [];
  for (const [r0, r1] of rr)
    for (const [c0, c1] of cc)
      pieces.push({
        r0,
        r1,
        c0,
        c1,
        open: { top: wrapR && r0 === 0, bottom: wrapR && r1 === R - 1, left: wrapC && c0 === 0, right: wrapC && c1 === C - 1 },
      });
  return pieces;
}

const key = (t: Implicant) => `${t.value & ~t.mask}/${t.mask}`;

/**
 * Gate cost of several two-level AND–OR outputs over the same n inputs, sharing what can be
 * shared: one NOT per complemented input used anywhere, one AND per distinct product of two or
 * more literals, and one OR per output with two or more terms.
 */
export function multiOutputCost(
  outputs: readonly (readonly Implicant[])[],
  n: number,
): { nots: number; ands: number; ors: number; gates: number; inputs: number; sharedTerms: number } {
  const negated = new Set<number>();
  const products = new Map<string, number>();
  const productInputs = new Map<string, number>();
  let ors = 0;
  let orInputs = 0;
  for (const terms of outputs) {
    if (terms.length >= 2) {
      ors++;
      orInputs += terms.length;
    }
    for (const t of terms) {
      for (let bit = 0; bit < n; bit++) if (!((t.mask >> bit) & 1) && !((t.value >> bit) & 1)) negated.add(bit);
      if (literalCount(t, n) >= 2) {
        products.set(key(t), (products.get(key(t)) ?? 0) + 1);
        productInputs.set(key(t), literalCount(t, n));
      }
    }
  }
  const ands = products.size;
  const sharedTerms = [...products.values()].filter((c) => c > 1).length;
  // Gate inputs (each NOT has one, each AND one per literal, each OR one per term) track wiring and
  // transistor count better than the number of gates, since a four-input AND costs more than a two-input one.
  const inputs = negated.size + [...productInputs.values()].reduce((a, b) => a + b, 0) + orInputs;
  return { nots: negated.size, ands, ors, gates: negated.size + ands + ors, inputs, sharedTerms };
}
