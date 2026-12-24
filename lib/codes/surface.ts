import { minimumMatching } from './matching';
import type { Rng } from './random';

/**
 * The rotated surface code of odd distance d: d × d data qubits, with checks on the squares between them.
 * We follow bit flips (X errors), which the Z-type checks see; phase flips behave identically with the
 * picture turned a quarter turn. Each Z check compares the parity of its two or four qubits.
 *
 * Here Z checks sit so that chains of flips can end unseen on the top and bottom edges. A chain running
 * all the way from top to bottom flips the logical qubit without setting off any alarm.
 */
export interface SurfaceCode {
  d: number;
  /** Z checks: position between qubits (row and column of the corner above and to the left, from −1) and qubits watched. */
  checks: { row: number; col: number; qubits: number[] }[];
  /** For each qubit, the one or two Z checks watching it. */
  watching: number[][];
  /** The X checks, drawn for completeness: they watch for phase flips. */
  others: { row: number; col: number; qubits: number[] }[];
  /** dist[a][b] between checks in data qubits; the last index is the open boundary. */
  dist: number[][];
  /** next[a][b]: qubit to cross and the node it leads to, along a shortest path from a to b. */
  hop: { qubit: number; to: number }[][];
}

const cache = new Map<number, SurfaceCode>();

export function surfaceCode(d: number): SurfaceCode {
  const known = cache.get(d);
  if (known) return known;
  const checks: SurfaceCode['checks'] = [];
  const others: SurfaceCode['others'] = [];
  for (let row = -1; row < d; row++)
    for (let col = -1; col < d; col++) {
      const qubits = [[row, col], [row, col + 1], [row + 1, col], [row + 1, col + 1]].filter(([r, c]) => r >= 0 && c >= 0 && r < d && c < d).map(([r, c]) => r * d + c);
      if (qubits.length < 2) continue;
      const z = (row + col + 2) % 2 === 1;
      const sideEdge = col === -1 || col === d - 1;
      const topEdge = row === -1 || row === d - 1;
      if (z && !topEdge) checks.push({ row, col, qubits });
      else if (!z && !sideEdge) others.push({ row, col, qubits });
    }
  const watching: number[][] = Array.from({ length: d * d }, () => []);
  checks.forEach((c, i) => c.qubits.forEach((q) => watching[q].push(i)));
  // Breadth-first distances on the graph whose edges are data qubits.
  const edge = checks.length;
  const links: { qubit: number; to: number }[][] = Array.from({ length: edge + 1 }, () => []);
  watching.forEach((w, qubit) => {
    const [a, b = edge] = w;
    links[a].push({ qubit, to: b });
    links[b].push({ qubit, to: a });
  });
  const dist: number[][] = [];
  const hop: { qubit: number; to: number }[][] = Array.from({ length: edge + 1 }, () => []);
  for (let target = 0; target <= edge; target++) {
    const far = new Array<number>(edge + 1).fill(Infinity);
    far[target] = 0;
    const queue = [target];
    while (queue.length) {
      const v = queue.shift()!;
      // The boundary is an end point, not a shortcut between two checks.
      if (v === edge && target !== edge) continue;
      for (const { qubit, to } of links[v]) if (far[to] === Infinity) {
        far[to] = far[v] + 1;
        hop[to][target] = { qubit, to: v };
        queue.push(to);
      }
    }
    dist.push(far);
  }
  const code: SurfaceCode = { d, checks, watching, others, dist, hop };
  cache.set(d, code);
  return code;
}

/** Checks whose parity is odd. */
export function alarms(code: SurfaceCode, flips: ReadonlySet<number>): number[] {
  return code.checks.flatMap((c, i) => (c.qubits.filter((q) => flips.has(q)).length % 2 ? [i] : []));
}

export interface SurfaceDecoding {
  /** Qubits the decoder flips back. */
  correction: Set<number>;
  /** Matched pairs of checks; the second is null when matched to an edge. */
  pairs: [number, number | null][];
}

/** Pair the alarms with each other or with an edge using as few flips as possible, and flip along the paths. */
export function decodeSurface(code: SurfaceCode, alarmed: readonly number[]): SurfaceDecoding {
  const k = alarmed.length;
  const edge = code.checks.length;
  // Each alarm gets a private copy of the boundary; copies pair with each other for nothing.
  const far = 4 * code.d;
  const weight = (i: number, j: number) => {
    const [a, b] = i < j ? [i, j] : [j, i];
    if (b < k) return code.dist[alarmed[a]][alarmed[b]];
    if (a >= k) return 0;
    return b - k === a ? code.dist[edge][alarmed[a]] : far;
  };
  const mate = minimumMatching(2 * k, weight);
  const correction = new Set<number>();
  const pairs: [number, number | null][] = [];
  const walk = (a: number, target: number) => {
    for (let at = a; at !== target; ) {
      const { qubit, to } = code.hop[at][target];
      if (!correction.delete(qubit)) correction.add(qubit);
      at = to;
    }
  };
  for (let i = 0; i < k; i++) {
    const m = mate[i];
    if (m >= k) {
      pairs.push([alarmed[i], null]);
      walk(alarmed[i], edge);
    } else if (m > i) {
      pairs.push([alarmed[i], alarmed[m]]);
      walk(alarmed[i], alarmed[m]);
    }
  }
  return { correction, pairs };
}

/**
 * Whether what is left after correction flips the logical qubit: the leftover has no alarms, so it is made of
 * loops and edge-to-edge chains, and crosses the top row an odd number of times exactly when it matters.
 */
export function logicalFlip(code: SurfaceCode, flips: ReadonlySet<number>, correction: ReadonlySet<number>): boolean {
  let crossings = 0;
  for (let c = 0; c < code.d; c++) if (flips.has(c) !== correction.has(c)) crossings++;
  return crossings % 2 === 1;
}

/** One trial at flip rate p: does the logical qubit survive decoding? */
export function surfaceTrial(code: SurfaceCode, p: number, rng: Rng): boolean {
  const flips = new Set<number>();
  for (let q = 0; q < code.d * code.d; q++) if (rng() < p) flips.add(q);
  return !logicalFlip(code, flips, decodeSurface(code, alarms(code, flips)).correction);
}
