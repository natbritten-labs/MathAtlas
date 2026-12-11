/**
 * The capital letters as graphs, sorted up to homeomorphism.
 *
 * Each letter is drawn as strokes of zero width in one stated style: a plain sans-serif with no
 * serifs, in which K's two arms meet the stem at one point, R's leg leaves the bowl a little to the
 * right of the stem, and Q's tail touches the ring from outside (or, in the second style, crosses
 * it). A stroke is a polyline; curves are polylines with many corners. The points where strokes
 * meet or turn are the vertices of a graph, and each segment is an edge.
 *
 * Two graphs drawn this way are homeomorphic exactly when they become isomorphic after every vertex
 * of degree 2 is smoothed away (its two edges merged into one). Corners and the samples along a
 * curve all have degree 2, so smoothing removes them; what is left is the letter’s skeleton:
 * ends (degree 1) and junctions (degree 3 or more), joined by edges that may be loops or repeated.
 * A component with no ends or junctions at all is a circle, kept as one vertex with a loop.
 *
 * The coarser sort, up to homotopy equivalence, only sees the number of independent loops: a
 * connected graph is homotopy equivalent to a wedge of E − V + 1 circles.
 */

type Pt = readonly [number, number];

/** The style of Q: its tail touches the ring from outside, or crosses it. */
export type QStyle = 'touching' | 'crossing';

export interface LetterDrawing {
  letter: string;
  /** Polylines in a box 4 wide and 6 tall, y pointing down. */
  strokes: Pt[][];
}

const round = (v: number) => Math.round(v * 1000) / 1000;

/** A point on an ellipse, angle in degrees measured anticlockwise on screen (y points down). */
function ellipsePoint(cx: number, cy: number, rx: number, ry: number, deg: number): Pt {
  const t = (deg * Math.PI) / 180;
  return [round(cx + rx * Math.cos(t)), round(cy - ry * Math.sin(t))];
}

/** An arc of an ellipse from angle a to angle b (degrees), sampled at most every 15°. */
function arc(cx: number, cy: number, rx: number, ry: number, a: number, b: number): Pt[] {
  const n = Math.max(1, Math.ceil(Math.abs(b - a) / 15));
  return Array.from({ length: n + 1 }, (_, i) => ellipsePoint(cx, cy, rx, ry, a + ((b - a) * i) / n));
}

/** The point of Q's ring where the tail meets it. */
const Q_JOIN = ellipsePoint(2, 3, 2, 3, -45);

/** The stroke drawings of A–Z in the stated style. */
export function letterDrawings(q: QStyle = 'touching'): LetterDrawing[] {
  const L = (letter: string, ...strokes: Pt[][]): LetterDrawing => ({ letter, strokes });
  return [
    L('A', [[0, 6], [1, 3], [2, 0], [3, 3], [4, 6]], [[1, 3], [3, 3]]),
    L('B', [[0, 0], [0, 3], [0, 6]], [[0, 0], [2.5, 0], ...arc(2.5, 1.5, 1.5, 1.5, 90, -90), [0, 3]], [[0, 3], [2.5, 3], ...arc(2.5, 4.5, 1.5, 1.5, 90, -90), [0, 6]]),
    L('C', arc(2, 3, 2, 3, 45, 315)),
    L('D', [[0, 0], [0, 6]], [[0, 0], [1.5, 0], ...arc(1.5, 3, 2.5, 3, 90, -90), [0, 6]]),
    L('E', [[4, 0], [0, 0], [0, 3], [0, 6], [4, 6]], [[0, 3], [3, 3]]),
    L('F', [[4, 0], [0, 0], [0, 3], [0, 6]], [[0, 3], [3, 3]]),
    L('G', [...arc(2, 3, 2, 3, 40, 360), [2.2, 3]]),
    L('H', [[0, 0], [0, 3], [0, 6]], [[4, 0], [4, 3], [4, 6]], [[0, 3], [4, 3]]),
    L('I', [[2, 0], [2, 6]]),
    L('J', [[3, 0], ...arc(1.5, 4.5, 1.5, 1.5, 0, -180)]),
    L('K', [[0, 0], [0, 3], [0, 6]], [[4, 0], [0, 3]], [[0, 3], [4, 6]]),
    L('L', [[0, 0], [0, 6], [4, 6]]),
    L('M', [[0, 6], [0, 0], [2, 4], [4, 0], [4, 6]]),
    L('N', [[0, 6], [0, 0], [4, 6], [4, 0]]),
    L('O', arc(2, 3, 2, 3, 0, 360)),
    L('P', [[0, 0], [0, 3], [0, 6]], [[0, 0], [2.5, 0], ...arc(2.5, 1.5, 1.5, 1.5, 90, -90), [0, 3]]),
    L(
      'Q',
      arc(2, 3, 2, 3, 0, 360),
      q === 'touching' ? [Q_JOIN, [4.3, 6.4]] : [[2.6, 4.3], Q_JOIN, [4.3, 6.4]],
    ),
    L('R', [[0, 0], [0, 3], [0, 6]], [[0, 0], [2.5, 0], ...arc(2.5, 1.5, 1.5, 1.5, 90, -90), [1.2, 3], [0, 3]], [[1.2, 3], [4, 6]]),
    L('S', [...arc(2, 1.5, 2, 1.5, 20, 270), ...arc(2, 4.5, 2, 1.5, 90, -160).slice(1)]),
    L('T', [[0, 0], [2, 0], [4, 0]], [[2, 0], [2, 6]]),
    L('U', [[0, 0], [0, 4], ...arc(2, 4, 2, 2, 180, 360).slice(1), [4, 0]]),
    L('V', [[0, 0], [2, 6], [4, 0]]),
    L('W', [[0, 0], [1, 6], [2, 2], [3, 6], [4, 0]]),
    L('X', [[0, 0], [2, 3], [4, 6]], [[4, 0], [2, 3], [0, 6]]),
    L('Y', [[0, 0], [2, 3]], [[4, 0], [2, 3]], [[2, 3], [2, 6]]),
    L('Z', [[0, 0], [4, 0], [0, 6], [4, 6]]),
  ];
}

/** A multigraph: vertices with positions, edges as vertex pairs (a loop has a = b). */
export interface Graph {
  points: Pt[];
  edges: [number, number][];
}

/** The graph of a drawing: one vertex per distinct stroke point, one edge per segment. */
export function graphOf(drawing: LetterDrawing): Graph {
  const index = new Map<string, number>();
  const points: Pt[] = [];
  const id = (p: Pt) => {
    const key = `${round(p[0])},${round(p[1])}`;
    let k = index.get(key);
    if (k === undefined) {
      k = points.length;
      index.set(key, k);
      points.push(p);
    }
    return k;
  };
  const seen = new Set<string>();
  const edges: [number, number][] = [];
  for (const stroke of drawing.strokes) {
    for (let i = 0; i + 1 < stroke.length; i++) {
      const a = id(stroke[i]);
      const b = id(stroke[i + 1]);
      if (a === b) continue;
      // A segment drawn twice is still one segment.
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push([a, b]);
    }
  }
  return { points, edges };
}

/** The skeleton: smooth every vertex of degree 2, keeping one vertex on each circle. */
export interface Skeleton {
  /** Original indices of the vertices that remain. */
  vertices: number[];
  /** Edges between positions in `vertices`. */
  edges: [number, number][];
  degrees: number[];
}

export function smooth(g: Graph): Skeleton {
  let edges = g.edges.map(([a, b]) => [a, b] as [number, number]);
  const alive = new Set(g.points.map((_, i) => i));
  for (;;) {
    const deg = new Map<number, number>();
    for (const v of alive) deg.set(v, 0);
    for (const [a, b] of edges) {
      deg.set(a, deg.get(a)! + 1);
      deg.set(b, deg.get(b)! + 1);
    }
    // A degree-2 vertex whose two edge-ends do not form a single loop.
    const v = [...alive].find((u) => deg.get(u) === 2 && !edges.some(([a, b]) => a === u && b === u));
    if (v === undefined) break;
    const incident = edges.filter(([a, b]) => a === v || b === v);
    const [e1, e2] = incident;
    const other = (e: [number, number]) => (e[0] === v ? e[1] : e[0]);
    edges = edges.filter((e) => e !== e1 && e !== e2);
    edges.push([other(e1), other(e2)]);
    alive.delete(v);
  }
  const vertices = [...alive].sort((a, b) => a - b);
  const pos = new Map(vertices.map((v, i) => [v, i]));
  const sk = edges.map(([a, b]) => [pos.get(a)!, pos.get(b)!] as [number, number]);
  const deg = new Array(vertices.length).fill(0);
  for (const [a, b] of sk) {
    deg[a]++;
    deg[b]++;
  }
  return { vertices, edges: sk, degrees: deg };
}

function permutations(n: number): number[][] {
  if (n === 0) return [[]];
  const out: number[][] = [];
  for (const p of permutations(n - 1)) for (let i = 0; i <= p.length; i++) out.push([...p.slice(0, i), n - 1, ...p.slice(i)]);
  return out;
}

/**
 * A canonical form of a small multigraph with loops: the least adjacency string over all vertex
 * orders that list vertices by decreasing degree. Two skeletons are isomorphic exactly when their
 * canonical forms agree. Skeletons of letters have at most six vertices.
 */
export function canonicalForm(sk: Skeleton): string {
  const n = sk.vertices.length;
  if (n > 8) throw new Error('Skeleton too large to canonicalise');
  const count = Array.from({ length: n }, () => new Array(n).fill(0));
  for (const [a, b] of sk.edges) {
    count[a][b]++;
    if (a !== b) count[b][a]++;
  }
  let best: string | null = null;
  for (const p of permutations(n)) {
    // Only orders with degrees non-increasing, so equal graphs meet on the same orders.
    let ok = true;
    for (let i = 0; i + 1 < n; i++) if (sk.degrees[p[i]] < sk.degrees[p[i + 1]]) ok = false;
    if (!ok) continue;
    const parts: string[] = [];
    for (let i = 0; i < n; i++) for (let j = i; j < n; j++) parts.push(String(count[p[i]][p[j]]));
    const s = `${n}:${parts.join(',')}`;
    if (best === null || s < best) best = s;
  }
  return best ?? '0:';
}

/** Independent loops of a graph: E − V + (number of components). */
function loopCount(sk: Skeleton): number {
  const parent = sk.vertices.map((_, i) => i);
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  for (const [a, b] of sk.edges) parent[find(a)] = find(b);
  const components = new Set(sk.vertices.map((_, i) => find(i))).size;
  return sk.edges.length - sk.vertices.length + components;
}

export interface LetterAnalysis {
  letter: string;
  drawing: LetterDrawing;
  graph: Graph;
  skeleton: Skeleton;
  form: string;
  loops: number;
  ends: number;
  junctions: number;
}

export function analyseLetters(q: QStyle = 'touching'): LetterAnalysis[] {
  return letterDrawings(q).map((drawing) => {
    const graph = graphOf(drawing);
    const skeleton = smooth(graph);
    return {
      letter: drawing.letter,
      drawing,
      graph,
      skeleton,
      form: canonicalForm(skeleton),
      loops: loopCount(skeleton),
      ends: skeleton.degrees.filter((d) => d === 1).length,
      junctions: skeleton.degrees.filter((d) => d >= 3).length,
    };
  });
}

/** Group letters into classes by a key, in order of first appearance. */
function groupBy(items: LetterAnalysis[], key: (a: LetterAnalysis) => string): string[][] {
  const groups = new Map<string, string[]>();
  for (const a of items) {
    const k = key(a);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(a.letter);
  }
  return [...groups.values()];
}

/** Classes up to homeomorphism: letters whose skeletons are isomorphic. */
export function homeomorphismClasses(q: QStyle = 'touching'): string[][] {
  return groupBy(analyseLetters(q), (a) => a.form);
}

/** Classes up to homotopy equivalence: letters with the same number of independent loops. */
export function homotopyClasses(q: QStyle = 'touching'): string[][] {
  return groupBy(analyseLetters(q), (a) => String(a.loops));
}

/** A plain description of a skeleton, for the demo. */
export function describeSkeleton(a: LetterAnalysis): string {
  const { skeleton, ends, junctions, loops } = a;
  if (skeleton.vertices.length === 1 && skeleton.edges.length === 1) return 'a circle';
  if (junctions === 0 && ends === 2) return 'an arc: a segment with two ends';
  const degs = skeleton.degrees.filter((d) => d >= 3).sort((x, y) => y - x);
  const junctionText =
    junctions === 1 ? `one junction where ${degs[0]} strands meet` : `${junctions} junctions (${degs.join(', ')} strands)`;
  const endText = ends === 0 ? 'no free ends' : ends === 1 ? 'one free end' : `${ends} free ends`;
  const loopText = loops === 0 ? 'no loops' : loops === 1 ? 'one loop' : `${loops} loops`;
  return `${junctionText}, ${endText}, ${loopText}`;
}
