import { combine, homology, loopClasses, quotient, smith, type AbelianGroup, type ChainComplex, type Column } from './algebra';
import { contours, type Contour } from './morse';
import type { Surface } from './surface';

/**
 * The Mayer–Vietoris sequence of a surface cut by a level of a height that passes through no corner.
 *
 * A is what lies below a little above the cut and B what lies above a little below it, so A ∩ B is one thin band for
 * each level curve. Pushed down to corners, A becomes the part spanned by the lower corners, and B the part spanned by
 * the higher ones. The maps are found from the curves themselves: every curve is pushed to the corners on either side.
 * Signs: a class c in A ∩ B goes to (c, −c), and a pair (a, b) goes to a + b.
 */
export interface SawCut {
  curves: Contour[];
  below: AbelianGroup[];
  above: AbelianGroup[];
  whole: AbelianGroup[];
  /** One column for each curve: its place in H₁(A), then minus its place in H₁(B). */
  onLoops: number[][];
  /** The same for pieces: H₀(A ∩ B) → H₀(A) ⊕ H₀(B). */
  onPieces: number[][];
  ranks: { h2: number; join1: number; into1: number; join0: number; into0: number; cut: number };
  /** H₁ of the whole, worked out from the maps alone. */
  predicted: AbelianGroup;
}
function part(s: Surface, keep: (corner: number) => boolean): { complex: ChainComplex; corner: Map<number, number>; edge: Map<number, number> } {
  const corner = new Map<number, number>();
  s.points.forEach((_, v) => keep(v) && corner.set(v, corner.size));
  const edge = new Map<number, number>();
  const d1: Column[] = [];
  s.edges.forEach(([a, b], e) => {
    if (!keep(a) || !keep(b)) return;
    edge.set(e, edge.size);
    d1.push(new Map([[corner.get(a)!, -1], [corner.get(b)!, 1]]));
  });
  const d2 = s.faces.flatMap((f, k): Column[] => (f.every(keep) ? [new Map(s.faceEdges[k].map(([e, x]): [number, number] => [edge.get(e)!, x]))] : []));
  return { complex: { sizes: [corner.size, edge.size, d2.length], d: [[], d1, d2] }, corner, edge };
}
const pieceOf = (c: ChainComplex): { of: number[]; n: number } => {
  const q = quotient(c.sizes[0], c.d[1]);
  return { of: q.places.map((p) => p.indexOf(1)), n: q.rank };
};
export function sawThrough(s: Surface, h: ArrayLike<number>, level: number): SawCut {
  const [low, high] = [part(s, (v) => h[v] < level), part(s, (v) => h[v] >= level)];
  const curves = contours(s, h, level);
  const sides = [low, high].map((p, side) => {
    const loops = loopClasses(p.complex);
    const pieces = pieceOf(p.complex);
    return {
      groups: homology(p.complex),
      loops: curves.map((c) => {
        const walk = c.map((e) => e[side]);
        return combine(loops, walk.flatMap((a, i): [number[], number][] => {
          const b = walk[(i + 1) % walk.length];
          return a === b ? [] : [[loops.places[p.edge.get(s.edgeOf(a, b))!], a < b ? 1 : -1]];
        }));
      }),
      pieces: curves.map((c) => Array.from({ length: pieces.n }, (_, i) => (pieces.of[p.corner.get(c[0][side])!] === i ? 1 : 0))),
    };
  });
  const minus = (v: number[]) => v.map((x) => 0 - x);
  const onLoops = curves.map((_, i) => [...sides[0].loops[i], ...minus(sides[1].loops[i])]);
  const onPieces = curves.map((_, i) => [...sides[0].pieces[i], ...minus(sides[1].pieces[i])]);
  const rank = (m: number[][]) => (m.length && m[0].length ? smith(m).diagonal.length : 0);
  const whole = homology({ sizes: [s.points.length, s.edges.length, s.faces.length], d: [[], s.edges.map(([a, b]): Column => new Map([[a, -1], [b, 1]])), s.faceEdges.map((f): Column => new Map(f))] });
  const n = curves.length;
  const [r1, r0] = [rank(onLoops), rank(onPieces)];
  const [below, above] = sides.map((x) => x.groups);
  // Exactness: H₁ of the whole is made of what the sum map cannot kill, and of the curves whose pieces cancel.
  const sum = below[1].rank + above[1].rank;
  const cokernel = onLoops[0]?.length ? smith(onLoops).diagonal.filter((v) => v > 1) : [];
  return {
    curves, below, above, whole, onLoops, onPieces,
    ranks: { h2: n - r1, join1: r1, into1: sum - r1, cut: n - r0, join0: r0, into0: below[0].rank + above[0].rank - r0 },
    predicted: { rank: sum - r1 + (n - r0), torsion: cokernel },
  };
}

/** Counts for a drawing of curves on the ball: corners, edges and pieces, and how many regions it leaves. */
export function regionsOf(corners: number, edges: number, piecesOfDrawing: number): { loops: number; regions: number } {
  const loops = edges - corners + piecesOfDrawing;
  return { loops, regions: loops + 1 };
}
