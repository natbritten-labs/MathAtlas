/**
 * Knot codes as text, in both directions: reading PD and Dowker–Thistlethwaite codes typed by a
 * reader, rebuilding a diagram from a DT code, and placing the labels of a code on a drawing.
 *
 * A DT code lists, for each odd visit 1, 3, 5, … of a walk round the knot, the even visit at the same
 * crossing (negative where the walk passes over at the even visit; see dtCode in ./diagram.ts). It
 * records the order of the crossings along the knot and which strand is on top, but not which way
 * each crossing turns in the plane. Rebuilding a diagram means choosing those turns so the result
 * can be drawn in the plane: a search over the choices, keeping the first planar one. For a prime
 * diagram the drawing is unique up to reflecting the plane, which turns the knot into its mirror
 * image, so a DT code fixes a prime knot only up to mirror image.
 */
import { type Diagram, DiagramError, type Quad, components, edgeEnds, fromPD, isPlanar, overInPos } from './diagram';
import type { Drawing, Vec2 } from './layout';

/** Largest DT code rebuilt (the search is exponential in the worst case). */
export const MAX_DT_CROSSINGS = 16;
/** Largest PD code accepted from text. */
const MAX_PD_CROSSINGS = 30;

const integers = (text: string) => (text.match(/-?\d+/g) ?? []).map(Number);

/** Reads a PD code from text such as "X[1,5,2,4] X[3,1,4,6] X[5,3,6,2]" or "[[1,5,2,4],[3,1,4,6],…]". */
export function parsePD(text: string): Diagram {
  const nums = integers(text);
  if (nums.length === 0) throw new DiagramError('Type some crossings, such as X[1,5,2,4] X[3,1,4,6] X[5,3,6,2].');
  if (nums.length % 4 !== 0) throw new DiagramError(`A PD code has four labels per crossing; this one has ${nums.length} numbers.`);
  if (nums.length / 4 > MAX_PD_CROSSINGS) throw new DiagramError(`At most ${MAX_PD_CROSSINGS} crossings, please.`);
  if (nums.some((v) => v <= 0)) throw new DiagramError('PD labels are positive whole numbers.');
  const pd: Quad[] = [];
  for (let i = 0; i < nums.length; i += 4) pd.push([nums[i], nums[i + 1], nums[i + 2], nums[i + 3]]);
  const d = fromPD(pd);
  if (!isPlanar(d)) throw new DiagramError('Every label appears twice, but no drawing in the plane joins the crossings this way.');
  return d;
}

/** Reads a DT code from text such as "4 6 2" or "[4, -8, 6, 2]", and checks it is a valid code. */
export function parseDT(text: string): number[] {
  const code = integers(text);
  if (code.length === 0) throw new DiagramError('Type the even numbers, such as 4 6 2 for the trefoil.');
  if (code.length > MAX_DT_CROSSINGS) throw new DiagramError(`At most ${MAX_DT_CROSSINGS} crossings, please.`);
  const n = code.length;
  const seen = new Set(code.map(Math.abs));
  if (seen.size !== n || code.some((v) => v === 0 || Math.abs(v) % 2 !== 0 || Math.abs(v) > 2 * n)) {
    throw new DiagramError(`A DT code with ${n} crossings uses each even number from 2 to ${2 * n} once (with any signs).`);
  }
  return code;
}

/**
 * The quads of a DT code with each crossing's turn chosen by `turn` (true: the over-strand runs from
 * position 3 to position 1, a right-handed crossing in PD terms).
 */
function quadsFor(code: readonly number[], turn: readonly boolean[]): { x: Quad[]; sign: (1 | -1)[] } {
  const n = code.length;
  const m = 2 * n;
  // Edge v runs into visit v, so visit v is entered by edge v and left by edge v + 1. Visit 1 is then
  // entered by edge 1, and dtCode reads the same code back when the walk starts on top.
  const inEdge = (v: number) => v;
  const outEdge = (v: number) => (v === m ? 1 : v + 1);
  const x: Quad[] = [];
  const sign: (1 | -1)[] = [];
  code.forEach((signedEven, k) => {
    const odd = 2 * k + 1;
    const even = Math.abs(signedEven);
    const evenOver = signedEven < 0;
    const u = evenOver ? odd : even;
    const o = evenOver ? even : odd;
    if (turn[k]) {
      x.push([inEdge(u), outEdge(o), outEdge(u), inEdge(o)]);
      sign.push(1);
    } else {
      x.push([inEdge(u), inEdge(o), outEdge(u), outEdge(o)]);
      sign.push(-1);
    }
  });
  return { x, sign };
}

export interface DTResult {
  diagram: Diagram;
  /** Turn choices tried before a planar one was found. */
  tried: number;
}

/**
 * Rebuilds a knot diagram from a DT code, or returns null when no choice of turns can be drawn in the
 * plane (the code is not realisable). The first crossing's turn is fixed, since flipping every turn
 * reflects the plane and gives the mirror image.
 */
export function fromDT(code: readonly number[]): DTResult | null {
  const n = code.length;
  if (n === 0) return { diagram: { x: [], sign: [], loops: 1 }, tried: 0 };
  if (n > MAX_DT_CROSSINGS) throw new DiagramError(`At most ${MAX_DT_CROSSINGS} crossings.`);
  const turn = new Array<boolean>(n).fill(false);
  let tried = 0;
  const total = 2 ** (n - 1);
  for (let mask = 0; mask < total; mask++) {
    for (let k = 1; k < n; k++) turn[k] = ((mask >> (k - 1)) & 1) === 1;
    tried++;
    const { x, sign } = quadsFor(code, turn);
    const d: Diagram = { x, sign, loops: 0 };
    if (isPlanar(d)) return { diagram: d, tried };
  }
  return null;
}

/** Reads and rebuilds a DT code in one go, with an error for codes that cannot be drawn. */
export function diagramFromDTText(text: string): Diagram {
  const res = fromDT(parseDT(text));
  if (!res) throw new DiagramError('This is a valid list of even numbers, but no knot diagram in the plane has it as its DT code.');
  return res.diagram;
}

// ---------------------------------------------------------------------------
// Labels on a drawing
// ---------------------------------------------------------------------------

interface Pass {
  s: number;
  crossing: number;
  /** The edge leaving the crossing along this strand. */
  out: number;
}

/** The passes of each drawn component through the crossings, in order along the strand. */
function passesByComponent(d: Diagram, dr: Drawing): Pass[][] {
  const out: Pass[][] = dr.strands.map(() => []);
  dr.crossings.forEach((c, i) => {
    const q = d.x[i];
    if (!q) return;
    out[c.under[0]]?.push({ s: c.under[1], crossing: i, out: q[2] });
    out[c.over[0]]?.push({ s: c.over[1], crossing: i, out: q[(overInPos(d.sign[i]) + 2) % 4] });
  });
  out.forEach((list) => list.sort((a, b) => a.s - b.s));
  return out;
}

function pointAt(strand: readonly Vec2[], s: number): Vec2 {
  const n = strand.length;
  const i = Math.floor(s);
  const f = s - i;
  const a = strand[((i % n) + n) % n], b = strand[(((i + 1) % n) + n) % n];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

/**
 * Where to write each edge label of the PD code on a drawing of the same diagram: halfway along the
 * edge, between the crossing it leaves and the next one (`ahead` is a point a little further on, which
 * gives the strand's direction there, so a label can sit beside the strand instead of on it). The drawing must be drawDiagram(d) or the
 * drawing of a projection whose diagram is d, so its crossings follow d's order.
 */
export function edgeLabelPositions(d: Diagram, dr: Drawing): { label: number; p: Vec2; ahead: Vec2 }[] {
  const res: { label: number; p: Vec2; ahead: Vec2 }[] = [];
  passesByComponent(d, dr).forEach((list, comp) => {
    const strand = dr.strands[comp];
    const n = strand.length;
    list.forEach((pass, k) => {
      const next = list[(k + 1) % list.length];
      let t = next.s;
      if (k === list.length - 1 || t <= pass.s) t += n;
      const mid = (pass.s + t) / 2;
      res.push({ label: pass.out, p: pointAt(strand, mid), ahead: pointAt(strand, mid + 0.5) });
    });
  });
  return res;
}

/**
 * The DT numbering of a knot diagram: for each crossing, its odd and even visit numbers, with the even
 * one negative where the walk passes over at the even visit. The same walk as dtCode in ./diagram.ts.
 */
export function dtVisits(d: Diagram): { odd: number; even: number }[] {
  const comps = components(d);
  if (comps.length !== 1) throw new DiagramError('Dowker–Thistlethwaite codes describe knots, not links.');
  const { head } = edgeEnds(d);
  const raw = comps[0];
  const start = Math.max(0, raw.findIndex((e) => head.get(e)![1] !== 0));
  const order = [...raw.slice(start), ...raw.slice(0, start)];
  const pos = new Map<number, number>();
  order.forEach((e, k) => pos.set(e, k + 1));
  return d.x.map((q, i) => {
    const u = pos.get(q[0])!;
    const o = pos.get(q[overInPos(d.sign[i])])!;
    const even = u % 2 === 0 ? u : o;
    const odd = u % 2 === 0 ? o : u;
    return { odd, even: even === o ? -even : even };
  });
}
