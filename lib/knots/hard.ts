/**
 * Hard diagrams of the unknot: diagrams with no move that lowers the crossing number, so untangling
 * them means making them worse first.
 *
 * The Gauss codes are from B. A. Burton, H.-C. Chang, M. Löffler, A. de Mesmay, C. Maria,
 * S. Schleimer, E. Sedgwick and J. Spreer, "Hard diagrams of the unknot", arXiv:2104.14076 (2021),
 * Appendix A, retrieved 9 December 2026. A Gauss code lists the crossings in the order a walk meets
 * them, positive when the walk passes over and negative when it passes under. Like a DT code it does
 * not say which way each crossing turns, so the diagram is rebuilt by searching the turns for one that
 * can be drawn in the plane (unique up to mirror image for these prime diagrams). The tests check that
 * each rebuilt diagram has Jones polynomial 1 and really can be untangled.
 */
import { type Diagram, DiagramError, type Quad, canonical, isPlanar } from './diagram';
import { r1Add, r1Remove, r1Sites, r2Add, r2AddOptions, r2Remove, r2Sites, r3Move, r3Sites } from './moves';

/** Largest Gauss code rebuilt by the turn search. */
const MAX_GAUSS_CROSSINGS = 16;

/** Rebuilds a knot diagram from a signed Gauss code, or null if no choice of turns is planar. */
export function fromGauss(code: readonly number[]): Diagram | null {
  const m = code.length;
  const labels = [...new Set(code.map(Math.abs))];
  const n = labels.length;
  if (m !== 2 * n) throw new DiagramError('A Gauss code meets every crossing exactly twice.');
  if (n > MAX_GAUSS_CROSSINGS) throw new DiagramError(`At most ${MAX_GAUSS_CROSSINGS} crossings.`);
  const visits = new Map<number, { over: number; under: number }>();
  code.forEach((c, i) => {
    const v = visits.get(Math.abs(c)) ?? { over: 0, under: 0 };
    if (c > 0) v.over = i + 1;
    else v.under = i + 1;
    visits.set(Math.abs(c), v);
  });
  for (const v of visits.values()) if (!v.over || !v.under) throw new DiagramError('Each crossing must be met once over and once under.');
  // Edge v runs into visit v and edge v + 1 out of it.
  const outEdge = (v: number) => (v === m ? 1 : v + 1);
  const crossings = labels.map((l) => visits.get(l)!);
  const total = 2 ** (n - 1);
  for (let mask = 0; mask < total; mask++) {
    const x: Quad[] = [];
    const sign: (1 | -1)[] = [];
    crossings.forEach(({ over: o, under: u }, k) => {
      const turn = k > 0 && ((mask >> (k - 1)) & 1) === 1;
      if (turn) {
        x.push([u, outEdge(o), outEdge(u), o]);
        sign.push(1);
      } else {
        x.push([u, o, outEdge(u), outEdge(o)]);
        sign.push(-1);
      }
    });
    const d: Diagram = { x, sign, loops: 0 };
    if (isPlanar(d)) return canonical(d);
  }
  return null;
}

export interface HardUnknot {
  id: string;
  name: string;
  source: string;
  gauss: number[];
}

export const HARD_UNKNOTS: readonly HardUnknot[] = [
  {
    id: 'culprit',
    name: 'The Culprit',
    source: 'Ken Millett’s 1988 diagram, studied by Kauffman and Lambropoulou',
    gauss: [-1, 2, -3, 4, -5, 6, 7, 8, -9, 10, -4, 5, -6, 3, -2, -7, -10, 1, -8, 9],
  },
  {
    id: 'goeritz',
    name: 'Goeritz’s unknot',
    source: 'Lebrecht Goeritz, Abh. Math. Sem. Univ. Hamburg 10 (1934)',
    gauss: [1, -2, 3, -4, -5, 6, -7, 8, -9, -10, 11, -1, 2, -3, 4, -11, 10, 7, -8, 9, -6, 5],
  },
];

export interface PathStep {
  diagram: Diagram;
  move: 'start' | 'R1' | 'R2' | 'R3' | 'R1 (add)' | 'R2 (add)';
}

/**
 * The greedy simplifier of ./moves.ts, recording every diagram on the way: remove kinks and bigons
 * while possible; when stuck, slide a triangle by R3 (preferring slides that open up a removal), at
 * most `maxR3` times. It never adds crossings, so it can stall above the minimum.
 */
export function greedyPath(d: Diagram, maxR3 = 200, first: PathStep[] = [{ diagram: d, move: 'start' }]): PathStep[] {
  let cur = canonical(d);
  const out = first.slice();
  let budget = maxR3;
  let seed = 12345;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let guard = 0; guard < 5000; guard++) {
    const k1 = r1Sites(cur);
    if (k1.length) {
      cur = r1Remove(cur, k1[0]);
      out.push({ diagram: cur, move: 'R1' });
      continue;
    }
    const k2 = r2Sites(cur);
    if (k2.length) {
      cur = r2Remove(cur, k2[0][0], k2[0][1]);
      out.push({ diagram: cur, move: 'R2' });
      continue;
    }
    if (budget <= 0) break;
    const k3 = r3Sites(cur);
    if (!k3.length) break;
    let next: Diagram | null = null;
    for (const site of k3) {
      const t = r3Move(cur, site);
      if (r1Sites(t).length || r2Sites(t).length) {
        next = t;
        break;
      }
    }
    cur = next ?? r3Move(cur, k3[Math.floor(rand() * k3.length)]);
    out.push({ diagram: cur, move: 'R3' });
    budget--;
  }
  // Trailing R3 slides that led nowhere change nothing that matters; drop them from the record.
  while (out.length > first.length && out[out.length - 1].move === 'R3') out.pop();
  return out;
}

export interface Detour {
  /** Every diagram along the way, from the hard diagram to the round circle. */
  steps: PathStep[];
  /** Crossings added before the descent began. */
  extra: number;
}


const keyOf = (d: Diagram) => canonical(d).x.map((q) => q.join(',')).join(';') + '|' + d.sign.join('');

interface Node {
  d: Diagram;
  parent: number;
  move: PathStep['move'];
}

/** Every diagram one move away, never above `cap` crossings (adding moves only when they fit). */
function neighbours(d: Diagram, cap: number): { d: Diagram; move: PathStep['move'] }[] {
  const out: { d: Diagram; move: PathStep['move'] }[] = [];
  for (const i of r1Sites(d)) out.push({ d: r1Remove(d, i), move: 'R1' });
  for (const [i, j] of r2Sites(d)) out.push({ d: r2Remove(d, i, j), move: 'R2' });
  for (const site of r3Sites(d)) out.push({ d: r3Move(d, site), move: 'R3' });
  if (d.x.length + 1 <= cap) {
    for (const e of [...new Set(d.x.flat())]) {
      for (const sign of [1, -1] as const) for (const under of [true, false]) out.push({ d: r1Add(d, e, sign, under), move: 'R1 (add)' });
    }
  }
  if (d.x.length + 2 <= cap) {
    for (const opt of r2AddOptions(d)) for (const over of [true, false]) out.push({ d: r2Add(d, opt, over), move: 'R2 (add)' });
  }
  return out;
}

/**
 * Breadth-first search through diagrams with at most `cap` crossings for one with fewer crossings
 * than the start. Returns the moves to it (without the start), or null after `maxNodes` diagrams.
 */
function searchDown(d: Diagram, cap: number, maxNodes: number): PathStep[] | null {
  const n = d.x.length;
  const nodes: Node[] = [{ d, parent: -1, move: 'start' }];
  const seen = new Set([keyOf(d)]);
  for (let head = 0; head < nodes.length && nodes.length < maxNodes; head++) {
    for (const nb of neighbours(nodes[head].d, cap)) {
      const key = keyOf(nb.d);
      if (seen.has(key)) continue;
      seen.add(key);
      nodes.push({ d: nb.d, parent: head, move: nb.move });
      if (nb.d.x.length < n) {
        const path: PathStep[] = [];
        for (let k = nodes.length - 1; k > 0; k = nodes[k].parent) path.unshift({ diagram: nodes[k].d, move: nodes[k].move });
        return path;
      }
    }
  }
  return null;
}

/**
 * Untangles a diagram of the unknot. Runs the greedy simplifier; wherever it stalls, searches for a
 * way down that stays within the stalled count (R3 slides only), then one extra crossing, then two,
 * and carries on greedily. Returns null if some stall has no way down within the search limit.
 */
export function untangle(d: Diagram, maxNodes = 20000): Detour | null {
  let steps = greedyPath(d);
  for (let round = 0; round < 50; round++) {
    const last = steps[steps.length - 1].diagram;
    if (last.x.length === 0) {
      return { steps, extra: Math.max(...steps.map((s) => s.diagram.x.length)) - d.x.length };
    }
    let down: PathStep[] | null = null;
    for (const extra of [0, 1, 2]) {
      down = searchDown(last, last.x.length + extra, maxNodes);
      if (down) break;
    }
    if (!down) return null;
    steps = greedyPath(down[down.length - 1].diagram, 200, [...steps, ...down]);
  }
  return null;
}
