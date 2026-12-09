/**
 * Oriented knot and link diagrams, stored as planar diagram (PD) codes.
 *
 * Convention (the Knot Atlas's, also KnotInfo's): every arc of the diagram between two crossings is an
 * edge with a label, and a crossing X[a, b, c, d] lists its four edges counterclockwise starting from
 * the incoming under-edge a, so c is the outgoing under-edge and b, d belong to the over-strand. The
 * over-strand runs b → d or d → b; the first makes the crossing left-handed (sign −1), the second
 * right-handed (sign +1). Every label occurs in exactly two crossings: once going in, once coming out.
 * Crossingless components (round circles drawn apart from the rest) are counted in `loops`.
 */

export type Quad = readonly [number, number, number, number];

export interface Diagram {
  readonly x: readonly Quad[];
  /** Sign of each crossing: +1 right-handed, −1 left-handed. Fixes the over-strand's direction. */
  readonly sign: readonly (1 | -1)[];
  /** Number of extra unknotted, unlinked components with no crossings. */
  readonly loops: number;
}

export class DiagramError extends Error {}

export const EMPTY: Diagram = { x: [], sign: [], loops: 1 };

/** Position (0–3) in the quad of the over-strand's incoming edge. */
export const overInPos = (s: 1 | -1) => (s === -1 ? 1 : 3);

/** Positions where a strand enters the crossing: 0 (under) and the over-in position. */
export function isInPos(s: 1 | -1, p: number): boolean {
  return p === 0 || p === overInPos(s);
}

/**
 * Builds a diagram from a PD code, working out which way each over-strand runs. When the labels of
 * each component are consecutive (the usual convention, and KnotInfo's), the direction is read from
 * them; otherwise it is solved so that every edge goes in at one end and out at the other.
 */
export function fromPD(pd: readonly Quad[], loops = 0): Diagram {
  const count = new Map<number, number>();
  for (const q of pd) for (const e of q) count.set(e, (count.get(e) ?? 0) + 1);
  for (const [e, k] of count) if (k !== 2) throw new DiagramError(`Edge ${e} appears ${k} times; every edge must appear exactly twice.`);
  if (pd.length === 0) return { x: [], sign: [], loops: Math.max(loops, 1) };

  // Which edges are already known to enter some crossing (as an under-in).
  const inAt = new Map<number, number>(); // edge -> crossing where it enters
  const outAt = new Map<number, number>();
  pd.forEach((q, i) => {
    if (inAt.has(q[0])) throw new DiagramError(`Edge ${q[0]} enters two crossings.`);
    inAt.set(q[0], i);
    if (outAt.has(q[2])) throw new DiagramError(`Edge ${q[2]} leaves two crossings.`);
    outAt.set(q[2], i);
  });
  const sign: (1 | -1 | 0)[] = pd.map(() => 0);
  const labels = [...count.keys()];
  const max = Math.max(...labels);
  const consecutive = labels.length === max && Math.min(...labels) === 1;
  const settle = (i: number, s: 1 | -1) => {
    const q = pd[i];
    const oi = s === -1 ? q[1] : q[3];
    const oo = s === -1 ? q[3] : q[1];
    if ((inAt.has(oi) && inAt.get(oi) !== i) || (outAt.has(oo) && outAt.get(oo) !== i)) return false;
    sign[i] = s;
    inAt.set(oi, i);
    outAt.set(oo, i);
    return true;
  };
  // Pass 1: forced choices, propagated until nothing changes.
  let changed = true;
  while (changed) {
    changed = false;
    pd.forEach((q, i) => {
      if (sign[i] !== 0) return;
      const bIn = inAt.has(q[1]) && inAt.get(q[1]) !== i;
      const dIn = inAt.has(q[3]) && inAt.get(q[3]) !== i;
      const bOut = outAt.has(q[1]) && outAt.get(q[1]) !== i;
      const dOut = outAt.has(q[3]) && outAt.get(q[3]) !== i;
      if (bIn || dOut) changed = settle(i, 1) || changed; // b already enters elsewhere: here it leaves, so d → b
      else if (dIn || bOut) changed = settle(i, -1) || changed;
    });
    if (!changed) {
      // Pass 2: use consecutive labels where they decide; otherwise choose freely.
      const i = sign.findIndex((s) => s === 0);
      if (i < 0) break;
      const q = pd[i];
      const next = (e: number) => (e % max) + 1;
      let s: 1 | -1 = 1;
      if (consecutive && next(q[1]) === q[3] && next(q[3]) !== q[1]) s = -1;
      if (!settle(i, s) && !settle(i, s === 1 ? -1 : 1)) throw new DiagramError('The PD code cannot be oriented consistently.');
      changed = true;
    }
  }
  return { x: pd.map((q) => [...q] as unknown as Quad), sign: sign as (1 | -1)[], loops };
}

/** For each edge: where it enters (crossing, position) and where it leaves. */
export interface EdgeEnds {
  head: Map<number, [number, number]>;
  tail: Map<number, [number, number]>;
}

export function edgeEnds(d: Diagram): EdgeEnds {
  const head = new Map<number, [number, number]>();
  const tail = new Map<number, [number, number]>();
  d.x.forEach((q, i) => {
    q.forEach((e, p) => {
      if (isInPos(d.sign[i], p)) head.set(e, [i, p]);
      else tail.set(e, [i, p]);
    });
  });
  return { head, tail };
}

/** The edge that follows e along its component. */
export function successor(d: Diagram): Map<number, number> {
  const next = new Map<number, number>();
  d.x.forEach((q, i) => {
    next.set(q[0], q[2]);
    const o = overInPos(d.sign[i]);
    next.set(q[o], q[(o + 2) % 4]);
  });
  return next;
}

/** Components with crossings, each as its cyclic list of edges (starting from its smallest label). */
export function components(d: Diagram): number[][] {
  const next = successor(d);
  const seen = new Set<number>();
  const out: number[][] = [];
  const labels = [...next.keys()].sort((a, b) => a - b);
  for (const start of labels) {
    if (seen.has(start)) continue;
    const cyc: number[] = [];
    let e = start;
    while (!seen.has(e)) {
      seen.add(e);
      cyc.push(e);
      e = next.get(e)!;
    }
    out.push(cyc);
  }
  return out;
}

export const componentCount = (d: Diagram) => components(d).length + d.loops;

export const crossingCount = (d: Diagram) => d.x.length;

export const writhe = (d: Diagram) => d.sign.reduce<number>((s, v) => s + v, 0);

/** Which component each edge belongs to. */
export function componentOfEdge(d: Diagram): Map<number, number> {
  const m = new Map<number, number>();
  components(d).forEach((c, i) => c.forEach((e) => m.set(e, i)));
  return m;
}

/** The two components meeting at each crossing: [under, over]. */
export function crossingComponents(d: Diagram): [number, number][] {
  const comp = componentOfEdge(d);
  return d.x.map((q, i) => [comp.get(q[0])!, comp.get(q[overInPos(d.sign[i])])!]);
}

/** Linking number of components i and j: half the sum of the signs of the crossings between them. */
export function linkingNumber(d: Diagram, i: number, j: number): number {
  const cc = crossingComponents(d);
  let s = 0;
  cc.forEach(([u, o], k) => {
    if ((u === i && o === j) || (u === j && o === i)) s += d.sign[k];
  });
  return s / 2;
}

/** Writhe counted over self-crossings only (crossings of a component with itself). */
export function selfWrithe(d: Diagram): number {
  const cc = crossingComponents(d);
  return cc.reduce((s, [u, o], k) => (u === o ? s + d.sign[k] : s), 0);
}

/** Relabels the edges 1, 2, 3, … along each component in turn (the standard form of a PD code). */
export function canonical(d: Diagram): Diagram {
  const map = new Map<number, number>();
  let k = 1;
  for (const c of components(d)) for (const e of c) map.set(e, k++);
  return { x: d.x.map((q) => q.map((e) => map.get(e)!) as unknown as Quad), sign: d.sign.slice(), loops: d.loops };
}

/** The PD code as a list of quads. */
export const pdOf = (d: Diagram): Quad[] => d.x.map((q) => [...q] as unknown as Quad);

/** The mirror image: every crossing switched. */
export function mirror(d: Diagram): Diagram {
  const x: Quad[] = [];
  const sign: (1 | -1)[] = [];
  d.x.forEach((q, i) => {
    const [a, b, c, e] = q;
    if (d.sign[i] === -1) {
      x.push([b, c, e, a]);
      sign.push(1);
    } else {
      x.push([e, a, b, c]);
      sign.push(-1);
    }
  });
  return { x, sign, loops: d.loops };
}

/** Switches the crossings listed. */
export function switchCrossings(d: Diagram, which: Iterable<number>): Diagram {
  const set = new Set(which);
  const m = mirror(d);
  return { x: d.x.map((q, i) => (set.has(i) ? m.x[i] : q)), sign: d.sign.map((s, i) => (set.has(i) ? m.sign[i] : s)), loops: d.loops };
}

/** Reverses the orientation of every component. */
export function reverse(d: Diagram): Diagram {
  return { x: d.x.map(([a, b, c, e]) => [c, e, a, b] as Quad), sign: d.sign.slice(), loops: d.loops };
}

/** Disjoint union, drawn side by side. */
export function disjointUnion(a: Diagram, b: Diagram): Diagram {
  const off = Math.max(0, ...a.x.flat());
  return {
    x: [...a.x, ...b.x.map((q) => q.map((e) => e + off) as unknown as Quad)],
    sign: [...a.sign, ...b.sign],
    loops: a.loops + b.loops,
  };
}

/**
 * Connected sum of two knot diagrams: cut one edge of each and join the ends, keeping orientations.
 * The result is a knot whose type does not depend on which edges are cut (for oriented knots).
 */
export function connectedSum(a: Diagram, b: Diagram): Diagram {
  if (a.x.length === 0) return b;
  if (b.x.length === 0) return a;
  const off = Math.max(...a.x.flat());
  const bx = b.x.map((q) => q.map((e) => e + off) as unknown as Quad);
  const e = a.x[0][0]; // an edge of a, entering crossing 0 of a as its under-in
  const f = bx[0][0];
  // e now enters b's crossing 0, and f enters a's crossing 0.
  const ax = a.x.map((q, i) => (i === 0 ? ([f, q[1], q[2], q[3]] as Quad) : q));
  const bx2 = bx.map((q, i) => (i === 0 ? ([e, q[1], q[2], q[3]] as Quad) : q));
  return canonical({ x: [...ax, ...bx2], sign: [...a.sign, ...b.sign], loops: a.loops + b.loops });
}

// ---------------------------------------------------------------------------
// Faces of the diagram (the regions of the plane it cuts out)
// ---------------------------------------------------------------------------

/** A corner of a face: crossing index and the position of the edge leaving the corner. */
export type Dart = readonly [number, number];

/**
 * The faces of the planar 4-valent graph, read from the counterclockwise order at each crossing. Each
 * face is the cyclic list of darts (crossing, position) met walking round it; the edge at that
 * position is the next side of the face. A connected diagram with n crossings has n + 2 faces.
 */
export function faces(d: Diagram): Dart[][] {
  const where = new Map<number, Dart[]>();
  d.x.forEach((q, i) => q.forEach((e, p) => {
    if (!where.has(e)) where.set(e, []);
    where.get(e)!.push([i, p]);
  }));
  const other = (i: number, p: number): Dart => {
    const ends = where.get(d.x[i][p])!;
    // An edge from a crossing to itself has both ends at the same crossing, at different positions.
    return ends[0][0] === i && ends[0][1] === p ? ends[1] : ends[0];
  };
  const seen = new Set<string>();
  const out: Dart[][] = [];
  d.x.forEach((_, i) => {
    for (let p = 0; p < 4; p++) {
      if (seen.has(`${i},${p}`)) continue;
      const face: Dart[] = [];
      let cur: Dart = [i, p];
      while (!seen.has(`${cur[0]},${cur[1]}`)) {
        seen.add(`${cur[0]},${cur[1]}`);
        face.push(cur);
        const [j, qq] = other(cur[0], cur[1]);
        cur = [j, (qq + 3) % 4]; // turn clockwise at the next crossing
      }
      out.push(face);
    }
  });
  return out;
}

/** True when the diagram's crossings form one connected piece (needed to draw it in one go). */
export function isConnected(d: Diagram): boolean {
  if (d.x.length === 0) return true;
  const where = new Map<number, number[]>();
  d.x.forEach((q, i) => q.forEach((e) => {
    if (!where.has(e)) where.set(e, []);
    where.get(e)!.push(i);
  }));
  const seen = new Set([0]);
  const stack = [0];
  while (stack.length) {
    const i = stack.pop()!;
    for (const e of d.x[i]) for (const j of where.get(e)!) if (!seen.has(j)) {
      seen.add(j);
      stack.push(j);
    }
  }
  return seen.size === d.x.length;
}

/** Checks that the code describes a diagram on the sphere (V − E + F = 2 for each connected piece). */
export function isPlanar(d: Diagram): boolean {
  if (!isConnected(d)) return splitPieces(d).every(isPlanar);
  if (d.x.length === 0) return true;
  return faces(d).length === d.x.length + 2;
}

/** Splits a diagram into its connected pieces (crossingless loops are dropped). */
export function splitPieces(d: Diagram): Diagram[] {
  const n = d.x.length;
  const where = new Map<number, number[]>();
  d.x.forEach((q, i) => q.forEach((e) => {
    if (!where.has(e)) where.set(e, []);
    where.get(e)!.push(i);
  }));
  const piece = new Array(n).fill(-1);
  let k = 0;
  for (let s = 0; s < n; s++) {
    if (piece[s] >= 0) continue;
    const stack = [s];
    piece[s] = k;
    while (stack.length) {
      const i = stack.pop()!;
      for (const e of d.x[i]) for (const j of where.get(e)!) if (piece[j] < 0) {
        piece[j] = k;
        stack.push(j);
      }
    }
    k++;
  }
  return Array.from({ length: k }, (_, p) => ({
    x: d.x.filter((_, i) => piece[i] === p),
    sign: d.sign.filter((_, i) => piece[i] === p),
    loops: 0,
  }));
}

// ---------------------------------------------------------------------------
// Dowker–Thistlethwaite codes
// ---------------------------------------------------------------------------

/**
 * The Dowker–Thistlethwaite code of a knot diagram: walk the knot numbering the crossings met 1, 2,
 * …, 2n; each crossing gets one odd and one even number, and the code lists the even partners of
 * 1, 3, 5, …. The walk starts just before a crossing met on its over-strand, and an even number is
 * negative where the strand passes over at that even visit. An alternating diagram then has an
 * all-positive code, as in KnotInfo's table.
 */
export function dtCode(d: Diagram): number[] {
  const comps = components(d);
  if (comps.length !== 1) throw new DiagramError('Dowker–Thistlethwaite codes describe knots, not links.');
  const { head } = edgeEnds(d);
  const raw = comps[0];
  const start = Math.max(0, raw.findIndex((e) => head.get(e)![1] !== 0));
  const order = [...raw.slice(start), ...raw.slice(0, start)];
  const pos = new Map<number, number>();
  order.forEach((e, k) => pos.set(e, k + 1)); // passing from edge e into the next crossing is visit k+1
  const partner = new Map<number, number>();
  d.x.forEach((q, i) => {
    const u = pos.get(q[0])!;
    const o = pos.get(q[overInPos(d.sign[i])])!;
    const even = u % 2 === 0 ? u : o;
    const odd = u % 2 === 0 ? o : u;
    if (even % 2 !== 0 || odd % 2 !== 1) throw new DiagramError('Every crossing needs one odd and one even visit.');
    partner.set(odd, even === o ? -even : even);
  });
  return [...partner.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v);
}

/** Formats a PD code, e.g. "X[1,5,2,4] X[3,1,4,6] X[5,3,6,2]". */
export function formatPD(d: Diagram): string {
  if (d.x.length === 0) return 'no crossings';
  return d.x.map((q) => `X[${q.join(',')}]`).join(' ');
}
