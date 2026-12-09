/**
 * Reidemeister moves and smoothings on PD codes, and a diagram simplifier.
 *
 * Every move is a local rewrite of the code. Removing crossings is done one way throughout: say which
 * edge ends are now joined, merge those labels, and count the groups left with no ends as new
 * crossingless loops. The moves that add crossings (R1 and R2) and the R3 slide build the new
 * crossings from the faces of the diagram, so the result is always a diagram in the plane.
 */
import {
  type Dart,
  type Diagram,
  type Quad,
  canonical,
  components,
  edgeEnds,
  faces,
  isInPos,
  overInPos,
} from './diagram';

/** Removes crossings, joining the given pairs of edge labels (labels in one group become one edge). */
function erase(d: Diagram, remove: ReadonlySet<number>, joins: readonly [number, number][]): Diagram {
  const parent = new Map<number, number>();
  const find = (e: number): number => {
    if (!parent.has(e)) parent.set(e, e);
    let r = e;
    while (parent.get(r) !== r) r = parent.get(r)!;
    parent.set(e, r);
    return r;
  };
  for (const [a, b] of joins) parent.set(find(a), find(b));
  const x: Quad[] = [];
  const sign: (1 | -1)[] = [];
  d.x.forEach((q, i) => {
    if (remove.has(i)) return;
    x.push(q.map(find) as unknown as Quad);
    sign.push(d.sign[i]);
  });
  // Groups that touched a removed crossing but have no ends left are closed loops.
  const touched = new Set<number>();
  for (const [a, b] of joins) {
    touched.add(find(a));
    touched.add(find(b));
  }
  const remaining = new Set(x.flat());
  let loops = d.loops;
  for (const g of touched) if (!remaining.has(g)) loops++;
  if (x.length === 0) loops = Math.max(loops, 1);
  return canonical({ x, sign, loops });
}

/** The oriented smoothing of crossing i (incoming under joins outgoing over, and vice versa). */
export function smooth(d: Diagram, i: number): Diagram {
  const q = d.x[i];
  const o = overInPos(d.sign[i]);
  return erase(d, new Set([i]), [
    [q[0], q[(o + 2) % 4]],
    [q[o], q[2]],
  ]);
}

/** The unoriented smoothings used by the Kauffman bracket: 'A' joins a–b and c–d, 'B' joins a–d and b–c. */
export function smoothAB(d: Diagram, i: number, kind: 'A' | 'B'): Diagram {
  const [a, b, c, e] = d.x[i];
  return erase(d, new Set([i]), kind === 'A' ? [[a, b], [c, e]] : [[a, e], [b, c]]);
}

const throughJoins = (q: Quad): [number, number][] => [
  [q[0], q[2]],
  [q[1], q[3]],
];

// ---------------------------------------------------------------------------
// Reidemeister I
// ---------------------------------------------------------------------------

/** Crossings with a kink: an edge leaving and re-entering the same crossing at adjacent positions. */
export function r1Sites(d: Diagram): number[] {
  return d.x.flatMap((q, i) => (q.some((e, p) => e === q[(p + 1) % 4]) ? [i] : []));
}

export function r1Remove(d: Diagram, i: number): Diagram {
  return erase(d, new Set([i]), throughJoins(d.x[i]));
}

/**
 * Adds a kink to edge e: sign +1 or −1, and the strand passes under on its first visit if
 * `underFirst`. Returns the new diagram with fresh labels.
 */
export function r1Add(d: Diagram, e: number, sign: 1 | -1, underFirst = true): Diagram {
  const { head, tail } = edgeEnds(d);
  if (!head.has(e)) throw new Error(`No edge ${e}`);
  const max = Math.max(0, ...d.x.flat());
  const [e1, e2, e3] = [max + 1, max + 2, max + 3];
  const x = d.x.map((q) => q.slice() as unknown as number[]);
  const [hi, hp] = head.get(e)!;
  const [ti, tp] = tail.get(e)!;
  x[ti][tp] = e1;
  x[hi][hp] = e3;
  let quad: Quad;
  if (underFirst) quad = sign === 1 ? [e1, e3, e2, e2] : [e1, e2, e2, e3];
  else quad = sign === 1 ? [e2, e2, e3, e1] : [e2, e1, e3, e2];
  return canonical({ x: [...(x as unknown as Quad[]), quad], sign: [...d.sign, sign], loops: d.loops });
}

/** A kink added to a crossingless loop: a one-crossing diagram of the unknot. */
export function kinkedLoop(sign: 1 | -1): Diagram {
  return { x: [sign === 1 ? [1, 2, 2, 1] : [1, 1, 2, 2]], sign: [sign], loops: 0 };
}

// ---------------------------------------------------------------------------
// Reidemeister II
// ---------------------------------------------------------------------------

/** Bigon faces whose two crossings can be removed together: the same strand is over at both. */
export function r2Sites(d: Diagram): [number, number][] {
  const out: [number, number][] = [];
  for (const f of faces(d)) {
    if (f.length !== 2) continue;
    const [[i, p], [j, r]] = f;
    if (i === j) continue;
    // The side leaving i at position p is one strand; it is over at i iff p is an over position.
    const overAt = (k: number, pos: number) => pos % 2 === overInPos(d.sign[k]) % 2;
    const e = d.x[i][p];
    // Find the position of edge e at j.
    const pj = d.x[j].findIndex((v, idx) => v === e && !(j === i && idx === p));
    if (pj < 0) continue;
    if (overAt(i, p) === overAt(j, pj)) out.push(i < j ? [i, j] : [j, i]);
    void r;
  }
  return out.filter((s, k) => out.findIndex((t) => t[0] === s[0] && t[1] === s[1]) === k);
}

export function r2Remove(d: Diagram, i: number, j: number): Diagram {
  return erase(d, new Set([i, j]), [...throughJoins(d.x[i]), ...throughJoins(d.x[j])]);
}

/** Does the walk round a face run along the edge's own direction at this dart? */
function walkAgrees(d: Diagram, dart: Dart): boolean {
  return !isInPos(d.sign[dart[0]], dart[1]);
}

export interface R2Option {
  face: number;
  /** Darts of the two sides on the face. */
  e: Dart;
  f: Dart;
}

/** Pairs of distinct edges on a common face, where one can be pushed across the other. */
export function r2AddOptions(d: Diagram): R2Option[] {
  const fs = faces(d);
  const out: R2Option[] = [];
  fs.forEach((face, fi) => {
    for (let a = 0; a < face.length; a++) for (let b = 0; b < face.length; b++) {
      if (a === b) continue;
      const ea = d.x[face[a][0]][face[a][1]];
      const eb = d.x[face[b][0]][face[b][1]];
      if (ea === eb) continue;
      out.push({ face: fi, e: face[a], f: face[b] });
    }
  });
  return out;
}

/**
 * Pushes a finger of edge e across edge f inside their common face, making two new crossings (a
 * Reidemeister II move). `eOver` says whether the finger passes over f.
 */
export function r2Add(d: Diagram, opt: R2Option, eOver: boolean): Diagram {
  const max = Math.max(0, ...d.x.flat());
  const [e1, e2, e3, f1, f2, f3] = [1, 2, 3, 4, 5, 6].map((k) => max + k);
  const x = d.x.map((q) => q.slice() as unknown as number[]);
  const relabel = (dart: Dart, startLabel: number, endLabel: number) => {
    const label = d.x[dart[0]][dart[1]];
    x[dart[0]][dart[1]] = startLabel;
    // The other end of the edge.
    let done = false;
    d.x.forEach((q, i) => q.forEach((v, p) => {
      if (done || v !== label || (i === dart[0] && p === dart[1])) return;
      x[i][p] = endLabel;
      done = true;
    }));
  };
  relabel(opt.e, e1, e3);
  relabel(opt.f, f1, f3);
  // Along the walk round the face (face on the left), with f running left to right below the finger:
  // the e-walk meets Xa then Xb; the f-walk meets Xb then Xa. Counterclockwise half-edges:
  //   Xa: [f-out f3, e-in e1, f-in f2, e-out e2]     Xb: [f-out f2, e-out e3, f-in f1, e-in e2]
  // (each "in/out" relative to the walk direction).
  const we = walkAgrees(d, opt.e);
  const wf = walkAgrees(d, opt.f);
  const build = (ring: { label: number; strand: 'e' | 'f'; walkIn: boolean }[]): { q: Quad; s: 1 | -1 } => {
    const isIn = (h: (typeof ring)[number]) => (h.strand === 'e' ? we : wf) === h.walkIn;
    const underStrand = eOver ? 'f' : 'e';
    const start = ring.findIndex((h) => h.strand === underStrand && isIn(h));
    const r = [0, 1, 2, 3].map((k) => ring[(start + k) % 4]);
    const s: 1 | -1 = isIn(r[1]) ? -1 : 1;
    return { q: r.map((h) => h.label) as unknown as Quad, s };
  };
  const xa = build([
    { label: f3, strand: 'f', walkIn: false },
    { label: e1, strand: 'e', walkIn: true },
    { label: f2, strand: 'f', walkIn: true },
    { label: e2, strand: 'e', walkIn: false },
  ]);
  const xb = build([
    { label: f2, strand: 'f', walkIn: false },
    { label: e3, strand: 'e', walkIn: false },
    { label: f1, strand: 'f', walkIn: true },
    { label: e2, strand: 'e', walkIn: true },
  ]);
  return canonical({
    x: [...(x as unknown as Quad[]), xa.q, xb.q],
    sign: [...d.sign, xa.s, xb.s],
    loops: d.loops,
  });
}

// ---------------------------------------------------------------------------
// Reidemeister III
// ---------------------------------------------------------------------------

/** Triangular faces where one strand is over (or under) at both of its crossings: R3 can slide it. */
export function r3Sites(d: Diagram): number[][] {
  const out: number[][] = [];
  for (const f of faces(d)) {
    if (f.length !== 3) continue;
    const cs = f.map(([i]) => i);
    if (new Set(cs).size !== 3) continue;
    if (r3Strands(d, f)) out.push(f.map(([i, p]) => i * 4 + p));
  }
  return out;
}

interface Passage {
  crossing: number;
  /** Position of the strand's incoming edge at this crossing. */
  inPos: number;
}

/** For a triangle face, the three strands with their (first, second) crossings, if R3 applies. */
function r3Strands(d: Diagram, f: readonly Dart[]): { first: Passage; second: Passage }[] | null {
  const { head, tail } = edgeEnds(d);
  const strands: { first: Passage; second: Passage }[] = [];
  for (const [i, p] of f) {
    const e = d.x[i][p];
    const [ti, tp] = tail.get(e)!;
    const [hi, hp] = head.get(e)!;
    strands.push({ first: { crossing: ti, inPos: (tp + 2) % 4 }, second: { crossing: hi, inPos: hp } });
  }
  const isOver = (ps: Passage) => ps.inPos === overInPos(d.sign[ps.crossing]);
  const ok = strands.some((s) => isOver(s.first) === isOver(s.second));
  return ok ? strands : null;
}

/** Performs R3 on a triangle face (given as darts encoded crossing·4 + position). */
export function r3Move(d: Diagram, site: readonly number[]): Diagram {
  const f: Dart[] = site.map((v) => [Math.floor(v / 4), v % 4]);
  const strands = r3Strands(d, f);
  if (!strands) throw new Error('R3 does not apply to this triangle.');
  const x = d.x.map((q) => q.slice() as unknown as number[]);
  for (const s of strands) {
    const { first: U, second: W } = s;
    const pIn = d.x[U.crossing][U.inPos];
    const pMid = d.x[U.crossing][(U.inPos + 2) % 4];
    const pOut = d.x[W.crossing][(W.inPos + 2) % 4];
    // At the strand's old first crossing it now runs mid → out; at the old second, in → mid.
    x[U.crossing][U.inPos] = pMid;
    x[U.crossing][(U.inPos + 2) % 4] = pOut;
    x[W.crossing][W.inPos] = pIn;
    x[W.crossing][(W.inPos + 2) % 4] = pMid;
  }
  return canonical({ x: x as unknown as Quad[], sign: d.sign.slice(), loops: d.loops });
}

// ---------------------------------------------------------------------------
// Simplifier
// ---------------------------------------------------------------------------

export interface SimplifyStep {
  move: 'R1' | 'R2' | 'R3';
  crossings: number;
}

/**
 * Greedy simplification: remove kinks and bigons while possible; when stuck, try R3 slides (in a fixed
 * pseudo-random order) that open up new removals. It never adds crossings, so it can get stuck on
 * diagrams that need to get worse before they get better.
 */
export function simplify(d: Diagram, maxR3 = 200): { diagram: Diagram; steps: SimplifyStep[] } {
  let cur = canonical(d);
  const steps: SimplifyStep[] = [];
  let r3Budget = maxR3;
  let seed = 12345;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let guard = 0; guard < 10000; guard++) {
    const k1 = r1Sites(cur);
    if (k1.length) {
      cur = r1Remove(cur, k1[0]);
      steps.push({ move: 'R1', crossings: cur.x.length });
      continue;
    }
    const k2 = r2Sites(cur);
    if (k2.length) {
      cur = r2Remove(cur, k2[0][0], k2[0][1]);
      steps.push({ move: 'R2', crossings: cur.x.length });
      continue;
    }
    if (r3Budget <= 0) break;
    const k3 = r3Sites(cur);
    if (!k3.length) break;
    // Prefer an R3 that creates an R1 or R2 opportunity.
    let moved = false;
    for (const site of k3) {
      const next = r3Move(cur, site);
      if (r1Sites(next).length || r2Sites(next).length) {
        cur = next;
        steps.push({ move: 'R3', crossings: cur.x.length });
        moved = true;
        break;
      }
    }
    if (!moved) {
      cur = r3Move(cur, k3[Math.floor(rand() * k3.length)]);
      steps.push({ move: 'R3', crossings: cur.x.length });
    }
    r3Budget--;
  }
  // Drop trailing R3 moves that led nowhere? They do not change the crossing count, so keep the record.
  return { diagram: cur, steps };
}

/** Number of components (with crossings) — re-exported for callers that only need the simplifier. */
export const pieces = (d: Diagram) => components(d).length;
