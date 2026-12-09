/**
 * Ribbon discs as movies of diagrams.
 *
 * A knot K is slice if it bounds a smooth disc in the four-ball; picture the fourth coordinate as
 * time, and the disc as a film whose frames are links in ordinary space. A generic disc is built from
 * three kinds of event: a birth (a small circle appears: a local minimum), a saddle (two arcs are
 * joined by a band and reconnected), and a death (a circle shrinks away: a maximum). A disc with no
 * deaths is a ribbon disc, and K is then a ribbon knot.
 *
 * Read backwards from K: do saddle moves (band moves) on K until the diagram is an unlink, then cap
 * every circle off with a disc. If one band turns K into a two-component unlink, the frames
 *     two circles (two births) → one saddle → K
 * are a ribbon disc for K: Euler characteristic 2 − 1 = 1, a disc.
 *
 * Here a band runs straight across one face of the diagram between two of its edges, untwisted. For
 * the result to stay oriented the two edges must run the same way round the face (so they are
 * antiparallel where the band meets them). The unlink is recognised by simplifying with Reidemeister
 * moves until no crossings are left, which is a proof when it succeeds.
 */
import { type Diagram, type Quad, canonical, componentCount, edgeEnds, faces, isInPos } from './diagram';
import { scramble } from './examples';
import { r1Remove, r1Sites, r2Remove, r2Sites, r3Move, r3Sites } from './moves';

export interface Band {
  /** The face the band crosses (index into faces(d)). */
  face: number;
  /** The two edges it joins. */
  e: number;
  f: number;
}

/** Every untwisted, orientation-compatible band across a face of the diagram. */
export function bandsOf(d: Diagram): Band[] {
  const out: Band[] = [];
  const seen = new Set<string>();
  faces(d).forEach((face, fi) => {
    const sides = face.map(([i, p]) => ({ e: d.x[i][p], forward: !isInPos(d.sign[i], p) }));
    for (let a = 0; a < sides.length; a++) {
      for (let b = a + 1; b < sides.length; b++) {
        const s = sides[a];
        const t = sides[b];
        if (s.e === t.e || s.forward !== t.forward) continue;
        const key = `${Math.min(s.e, t.e)}-${Math.max(s.e, t.e)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ face: fi, e: s.e, f: t.e });
      }
    }
  });
  return out;
}

/**
 * The band move along a band: e (from A to B) and f (from C to D) become A → D and C → B. Crossing
 * signs do not change, since every strand keeps its direction.
 */
export function bandMove(d: Diagram, band: Pick<Band, 'e' | 'f'>): Diagram {
  const { head } = edgeEnds(d);
  const he = head.get(band.e);
  const hf = head.get(band.f);
  if (!he || !hf) throw new Error('Both edges of a band must be edges of the diagram.');
  const x = d.x.map((q) => q.slice());
  x[he[0]][he[1]] = band.f;
  x[hf[0]][hf[1]] = band.e;
  return canonical({ x: x as unknown as Quad[], sign: d.sign.slice(), loops: d.loops });
}

export interface Frame {
  diagram: Diagram;
  /** What happened to reach this frame from the previous one. */
  event: 'start' | 'R1' | 'R2' | 'R3' | 'saddle';
}

/**
 * Greedy simplification that records every diagram on the way (kinks and bigons first; when stuck, an
 * R3 slide that opens up a removal, else any R3 in a fixed order). Stops when no crossings are left,
 * when stuck, or after `maxR3` slides.
 */
export function simplifyFrames(d: Diagram, maxR3 = 60): Frame[] {
  const frames: Frame[] = [];
  let cur = d;
  let budget = maxR3;
  let k = 0;
  for (let guard = 0; guard < 2000 && cur.x.length > 0; guard++) {
    const k1 = r1Sites(cur);
    if (k1.length) {
      cur = r1Remove(cur, k1[0]);
      frames.push({ diagram: cur, event: 'R1' });
      continue;
    }
    const k2 = r2Sites(cur);
    if (k2.length) {
      cur = r2Remove(cur, k2[0][0], k2[0][1]);
      frames.push({ diagram: cur, event: 'R2' });
      continue;
    }
    if (budget-- <= 0) break;
    const k3 = r3Sites(cur);
    if (!k3.length) break;
    const helpful = k3.map((s) => r3Move(cur, s)).find((n) => r1Sites(n).length || r2Sites(n).length);
    cur = helpful ?? r3Move(cur, k3[k++ % k3.length]);
    frames.push({ diagram: cur, event: 'R3' });
  }
  return frames;
}

/** True when Reidemeister moves reduce the diagram to crossingless circles (a proof that it is an unlink). */
export function reducesToUnlink(d: Diagram, maxR3 = 60): boolean {
  if (d.x.length === 0) return true;
  const f = simplifyFrames(d, maxR3);
  return f.length > 0 && f[f.length - 1].diagram.x.length === 0;
}

export interface RibbonMovie {
  band: Band;
  /** K, then the saddle, then Reidemeister moves down to an unlink of two circles. */
  frames: Frame[];
}

/**
 * Looks for one band that turns the knot into a two-component unlink, and returns the film of the
 * resulting ribbon disc read from K downwards. Null if no single band across a face works (which does
 * not show the knot is not ribbon: a different diagram, a twisted band or more bands may be needed).
 */
export function findRibbonMovie(d: Diagram, maxR3 = 60): RibbonMovie | null {
  if (componentCount(d) !== 1) throw new Error('Ribbon discs are found here for knots only.');
  let best: RibbonMovie | null = null;
  for (const band of bandsOf(d)) {
    const after = bandMove(d, band);
    if (componentCount(after) !== 2) continue;
    const rest = simplifyFrames(after, maxR3);
    const end = rest.length ? rest[rest.length - 1].diagram : after;
    if (end.x.length !== 0) continue;
    const frames: Frame[] = [{ diagram: d, event: 'start' }, { diagram: after, event: 'saddle' }, ...rest];
    if (!best || frames.length < best.frames.length) best = { band, frames };
  }
  return best;
}

export interface RibbonSearch {
  movie: RibbonMovie | null;
  /** The diagram the band was found on: the given one, or one made from it by R2 moves. */
  diagram: Diagram;
  /** R2 moves used to reach that diagram (0 for the given diagram), and the seed that chose them. */
  moves: number;
  seed: number;
  /** Diagrams tried. */
  tried: number;
}

/**
 * Looks for a one-band ribbon movie on the diagram, and if there is none, on diagrams made from it by
 * one or two Reidemeister II moves (chosen by `scramble` with seeds 1 … maxSeed). An R2 move lets a
 * band pass over or under a strand, which a band across a single face cannot do.
 */
export function searchRibbonMovie(d: Diagram, { maxMoves = 2, maxSeed = 60 }: { maxMoves?: number; maxSeed?: number } = {}): RibbonSearch {
  let tried = 1;
  const direct = findRibbonMovie(d);
  if (direct) return { movie: direct, diagram: d, moves: 0, seed: 0, tried };
  for (let moves = 1; moves <= maxMoves; moves++) {
    for (let seed = 1; seed <= maxSeed; seed++) {
      const s = scramble(d, moves, seed);
      tried++;
      const m = findRibbonMovie(s);
      if (m) return { movie: m, diagram: s, moves, seed, tried };
    }
  }
  return { movie: null, diagram: d, moves: 0, seed: 0, tried };
}
