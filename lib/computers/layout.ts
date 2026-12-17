/**
 * Automatic layout for circuit diagrams: inputs on the left, outputs on the right, and every other
 * gate in a column one past the furthest gate feeding it (feedback edges ignored), with rows
 * ordered to keep wires short.
 */
import type { Circuit } from './logic';

export interface GatePosition {
  /** Column (0 = inputs). Fractional values are allowed. */
  x: number;
  /** Row. Fractional values are allowed. */
  y: number;
}

export type CircuitLayout = Record<string, GatePosition>;

export function autoLayout(c: Circuit): CircuitLayout {
  const ids = c.gates.map((g) => g.id);
  const byId = new Map(c.gates.map((g) => [g.id, g]));
  const col = new Map<string, number>();
  // Longest-path columns by relaxation, ignoring edges that would create a cycle (bounded passes).
  for (const g of c.gates) col.set(g.id, g.kind === 'INPUT' || g.kind === 'CONST0' || g.kind === 'CONST1' ? 0 : 1);
  for (let pass = 0; pass < Math.min(ids.length, 60); pass++) {
    let changed = false;
    for (const g of c.gates) {
      if (g.kind === 'INPUT' || g.kind === 'CONST0' || g.kind === 'CONST1') continue;
      for (const i of g.inputs) {
        const want = (col.get(i) ?? 0) + 1;
        if (want > col.get(g.id)! && want <= ids.length) {
          col.set(g.id, want);
          changed = true;
        }
      }
    }
    if (!changed) break;
  }
  const maxCol = Math.max(1, ...[...col.values()]);
  const lastCol = Math.max(maxCol, ...c.gates.filter((g) => g.kind !== 'OUTPUT').map((g) => col.get(g.id)! + 1));
  for (const g of c.gates) if (g.kind === 'OUTPUT') col.set(g.id, lastCol);
  // Compress empty columns.
  const used = [...new Set(col.values())].sort((a, b) => a - b);
  for (const g of c.gates) col.set(g.id, used.indexOf(col.get(g.id)!));
  const columns: string[][] = [];
  for (const id of ids) (columns[col.get(id)!] ??= []).push(id);
  const row = new Map<string, number>();
  columns.forEach((list) => list?.forEach((id, k) => row.set(id, k)));
  // Barycentre ordering, a few sweeps.
  for (let sweep = 0; sweep < 4; sweep++) {
    for (let k = 1; k < columns.length; k++) {
      const list = columns[k];
      if (!list) continue;
      const bary = (id: string) => {
        const ins = byId.get(id)!.inputs.filter((i) => col.get(i)! < k);
        return ins.length ? ins.reduce((s, i) => s + row.get(i)!, 0) / ins.length : row.get(id)!;
      };
      list.sort((a, b) => bary(a) - bary(b));
      list.forEach((id, i) => row.set(id, i));
    }
  }
  const tallest = Math.max(...columns.map((l) => l?.length ?? 0));
  const layout: CircuitLayout = {};
  columns.forEach((list) => {
    if (!list) return;
    const offset = (tallest - list.length) / 2;
    list.forEach((id, i) => (layout[id] = { x: col.get(id)!, y: i + offset }));
  });
  return layout;
}

/** Replace gates with too few inputs by an undriven buffer (its output stays X), so unfinished circuits still simulate. */
export function sanitizeCircuit(c: Circuit, minInputs: (kind: string) => number): Circuit {
  const ids = new Set(c.gates.map((g) => g.id));
  return {
    gates: c.gates.map((g) => {
      const inputs = g.inputs.filter((i) => ids.has(i) && c.gates.find((h) => h.id === i)?.kind !== 'OUTPUT');
      if (inputs.length >= minInputs(g.kind)) return { ...g, inputs };
      // An unconnected lamp stays a lamp (showing X); an unfinished gate becomes an undriven buffer.
      return g.kind === 'OUTPUT' ? { ...g, inputs: [] } : { ...g, kind: 'BUF' as const, inputs: [] };
    }),
  };
}
