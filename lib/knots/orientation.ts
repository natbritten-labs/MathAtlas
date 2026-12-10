/**
 * Orientation and crossing signs. Reversing a whole knot leaves every crossing sign alone (both
 * strands at each crossing turn round), so the writhe of a knot diagram does not depend on the
 * direction chosen. Reversing one component of a link flips the sign of every crossing between it
 * and the other components, so the linking number changes sign.
 */
import { type Diagram, type Quad, canonical, componentOfEdge, overInPos } from './diagram';
import type { Drawing, Vec2 } from './layout';

/** Reverses the direction of one component (numbered as in components(d)). */
export function reverseComponent(d: Diagram, k: number): Diagram {
  const comp = componentOfEdge(d);
  const x: Quad[] = [];
  const sign: (1 | -1)[] = [];
  d.x.forEach((q, i) => {
    const [a, b, c, e] = q;
    const under = comp.get(a) === k;
    const over = comp.get(q[overInPos(d.sign[i])]) === k;
    if (under && over) {
      x.push([c, e, a, b]);
      sign.push(d.sign[i]);
    } else if (under) {
      x.push([c, e, a, b]);
      sign.push(d.sign[i] === 1 ? -1 : 1);
    } else if (over) {
      x.push([a, b, c, e]);
      sign.push(d.sign[i] === 1 ? -1 : 1);
    } else {
      x.push([a, b, c, e]);
      sign.push(d.sign[i]);
    }
  });
  return canonical({ x, sign, loops: d.loops });
}

/** Numbers of right-handed (+1) and left-handed (−1) crossings. */
export function signCounts(d: Diagram): { positive: number; negative: number } {
  const positive = d.sign.filter((s) => s === 1).length;
  return { positive, negative: d.sign.length - positive };
}

/** The same drawing with one strand's direction reversed (sample order and crossing positions follow). */
export function reverseDrawnStrand(dr: Drawing, k: number): Drawing {
  const n = dr.strands[k]?.length ?? 0;
  if (n === 0) return dr;
  const flip = ([c, s]: [number, number]): [number, number] => (c === k ? [c, (n - s) % n] : [c, s]);
  return {
    strands: dr.strands.map((s, c) => (c === k ? s.map((_, i) => s[(n - i) % n]) : s)),
    crossings: dr.crossings.map((c) => {
      const flipped = (c.over[0] === k) !== (c.under[0] === k);
      return { ...c, over: flip(c.over), under: flip(c.under), sign: flipped ? (c.sign === 1 ? -1 : 1) : c.sign };
    }),
  };
}

/** The mirror image of a drawing: the same curves with every crossing switched. */
export function mirrorDrawing(dr: Drawing): Drawing {
  return { strands: dr.strands, crossings: dr.crossings.map((c) => ({ ...c, over: c.under, under: c.over, sign: c.sign === 1 ? -1 : 1 })) };
}

/** Unit directions of the over- and under-strands at a drawn crossing (math axes, y up). */
export function crossingDirections(dr: Drawing, i: number): { over: Vec2; under: Vec2 } {
  const dir = ([comp, s]: [number, number]): Vec2 => {
    const st = dr.strands[comp];
    const n = st.length;
    const j = Math.floor(s);
    const a = st[(((j - 1) % n) + n) % n], b = st[(j + 2) % n];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  const c = dr.crossings[i];
  return { over: dir(c.over), under: dir(c.under) };
}
