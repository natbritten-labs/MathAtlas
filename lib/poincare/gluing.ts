/**
 * Cut-and-paste on gluing words: the classification of closed surfaces, run step by step.
 *
 * A closed surface is a polygon whose edges are glued in pairs, recorded as a word read round the
 * boundary (`surfaces.ts`). The classification theorem says every such word can be changed, without
 * changing the surface, into exactly one normal form:
 *   - aa⁻¹ (the sphere),
 *   - a₁b₁a₁⁻¹b₁⁻¹ … a_gb_ga_g⁻¹b_g⁻¹ (g handles, a connected sum of g tori), or
 *   - a₁a₁ a₂a₂ … a_ka_k (k cross-caps, a connected sum of k projective planes).
 *
 * Every move here is built from one honest operation, `cutAndGlue`: cut the polygon along a
 * diagonal (a new letter y), then glue the two pieces back together along a letter that occurs once
 * in each piece. That is a homeomorphism of the surface, so χ and orientability never change. The
 * moves, in the order the reduction uses them:
 *   1. cancel   — fold away an adjacent pair xx⁻¹ (while the word is longer than two letters);
 *   2. one vertex — cut off the triangle at a corner and glue it back elsewhere, until every corner
 *      of the polygon is the same point of the surface;
 *   3. cross-cap — …x…x… becomes yy…: two edges with the same arrow direction brought together;
 *   4. handle   — …a…b…a⁻¹…b⁻¹… becomes cdc⁻¹d⁻¹… (two cuts);
 *   5. trade    — a cross-cap next to a handle becomes three cross-caps (three cuts), since
 *      a torus # projective plane is three projective planes;
 *   6. relabel  — rotate the word to start at a block and rename the letters a, b, c, ….
 *
 * The square demo also uses `crossEdge`, which says where a walker reappears after walking off an
 * edge of the polygon, and whether it comes back mirrored.
 */

import { analyseSurface, normalForm, parseSurfaceWord, type EdgeLabel, type SurfaceInfo } from './surfaces';

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';

/** The word read backwards with every arrow reversed (the same polygon seen from behind). */
function reverseWord(edges: readonly EdgeLabel[]): EdgeLabel[] {
  return edges
    .slice()
    .reverse()
    .map((e) => ({ letter: e.letter, dir: (e.dir === 1 ? -1 : 1) as 1 | -1 }));
}

const rotate = <T>(xs: readonly T[], k: number): T[] => {
  const n = xs.length;
  if (n === 0) return [];
  const r = ((k % n) + n) % n;
  return xs.slice(r).concat(xs.slice(0, r));
};

const show = (e: EdgeLabel) => (e.dir === 1 ? e.letter : `${e.letter}⁻¹`);

/** A letter not used in the word, or null if all 26 are taken. */
function freshLetter(edges: readonly EdgeLabel[]): string | null {
  const used = new Set(edges.map((e) => e.letter));
  for (const c of ALPHABET) if (!used.has(c)) return c;
  return null;
}

// ─── the one operation: cut along a diagonal, glue along an edge ────────────────────────────────

/** A run of edges that moves as one piece (a single edge, or a block a template leaves untouched). */
interface Item {
  id: string;
  edges: EdgeLabel[];
}

const invertItem = (it: Item): Item => ({ id: it.id, edges: reverseWord(it.edges) });
const flatten = (items: readonly Item[]): EdgeLabel[] => items.flatMap((it) => it.edges);
const isEdge = (it: Item, letter: string) => it.edges.length === 1 && it.edges[0].letter === letter;
const singles = (edges: readonly EdgeLabel[]): Item[] => edges.map((e, i) => ({ id: `e${i}`, edges: [e] }));

/**
 * Cut the polygon along a diagonal from corner i to corner j (corner k sits before item k), naming
 * the cut `fresh`, then glue the two pieces back along `glue`, which must occur once in each piece.
 * Piece 1 (the items from corner i forward to corner j) gets the cut as `fresh`⁻¹, piece 2 as
 * `fresh`. Defining the pieces by direction, not by which index is smaller, makes every cut
 * commute with rotating the word, so a template of cuts works wherever the word starts. If the two copies of
 * `glue` point the same way round their pieces, piece 1 is turned over first. Gluing a piece that
 * reads x·α to one that reads x⁻¹·β leaves the polygon α·β.
 */
function cutAndGlue(items: readonly Item[], i: number, j: number, glue: string, fresh: string): Item[] | null {
  const n = items.length;
  if (!Number.isInteger(i) || !Number.isInteger(j) || i < 0 || j < 0 || i >= n || j >= n || i === j) return null;
  // Piece 1 runs forward round the boundary from corner i to corner j, piece 2 from j back to i.
  const arc = (from: number, to: number) => (from < to ? items.slice(from, to) : [...items.slice(from), ...items.slice(0, to)]);
  let p1: Item[] = [...arc(i, j), { id: `${fresh}#1`, edges: [{ letter: fresh, dir: -1 }] }];
  const p2: Item[] = [...arc(j, i), { id: `${fresh}#2`, edges: [{ letter: fresh, dir: 1 }] }];
  const k1 = p1.filter((it) => isEdge(it, glue));
  const k2 = p2.filter((it) => isEdge(it, glue));
  if (k1.length !== 1 || k2.length !== 1) return null;
  if (k1[0].edges[0].dir === k2[0].edges[0].dir) p1 = p1.slice().reverse().map(invertItem);
  const r1 = rotate(p1, p1.findIndex((it) => isEdge(it, glue)));
  const r2 = rotate(p2, p2.findIndex((it) => isEdge(it, glue)));
  const [x, y] = r1[0].edges[0].dir === 1 ? [r1, r2] : [r2, r1];
  return [...x.slice(1), ...y.slice(1)];
}

// ─── reduction to normal form ───────────────────────────────────────────────────────────────────

type MoveKind = 'cancel' | 'one-vertex' | 'cross-cap' | 'handle' | 'trade' | 'relabel';

interface ReductionStep {
  kind: MoveKind;
  /** A short name for the move: "Cancel bb⁻¹", "Bring the c’s together". */
  title: string;
  /** One or two sentences on what the move does. */
  note: string;
  /** For moves made of several cuts: [this cut, number of cuts]. */
  part?: [number, number];
  before: EdgeLabel[];
  after: EdgeLabel[];
  /** The corners of `before` joined by the cut (corner k sits before edge k). */
  cut?: [number, number];
  /** The letter the pieces are glued back along. */
  glue?: string;
  /** The new letter the cut becomes. */
  fresh?: string;
  /** Edges of `before` the move acts on. */
  focus: number[];
}

export interface Reduction {
  steps: ReductionStep[];
  /** The word at the end: the normal form. */
  final: EdgeLabel[];
  info: SurfaceInfo;
  /** False only if the step limit was reached (never for valid words in practice). */
  complete: boolean;
}

const STEP_LIMIT = 2000;


/** The position of an adjacent pair xx⁻¹ (cyclically), or −1. */
function findCancellation(edges: readonly EdgeLabel[]): number {
  const n = edges.length;
  if (n <= 2) return -1;
  for (let i = 0; i < n; i++) {
    const p = edges[i];
    const q = edges[(i + 1) % n];
    if (p.letter === q.letter && p.dir !== q.dir) return i;
  }
  return -1;
}

/** Positions of the two copies of each letter. */
function positions(edges: readonly EdgeLabel[]): Map<string, [number, number]> {
  const m = new Map<string, number[]>();
  edges.forEach((e, i) => m.set(e.letter, [...(m.get(e.letter) ?? []), i]));
  return new Map([...m].map(([l, [i, j]]) => [l, [i, j] as [number, number]]));
}

const cyclicallyAdjacent = (i: number, j: number, n: number) => (j - i + n) % n === 1 || (i - j + n) % n === 1;

/** Which edges are already part of a finished block: a cross-cap xx or a handle uvu⁻¹v⁻¹. */
function blockEdges(edges: readonly EdgeLabel[]): Set<number> {
  const n = edges.length;
  const done = new Set<number>();
  const pos = positions(edges);
  for (const [, [i, j]] of pos) {
    if (edges[i].dir === edges[j].dir && cyclicallyAdjacent(i, j, n)) {
      done.add(i);
      done.add(j);
    }
  }
  for (let k = 0; k < n; k++) {
    const [u, v, U, V] = [0, 1, 2, 3].map((d) => edges[(k + d) % n]);
    if (n >= 4 && u.letter !== v.letter && U.letter === u.letter && U.dir !== u.dir && V.letter === v.letter && V.dir !== v.dir) {
      for (let d = 0; d < 4; d++) done.add((k + d) % n);
    }
  }
  return done;
}

/** Split a word into finished blocks after a rotation, if it can be. */
function parseBlocks(edges: readonly EdgeLabel[]): { shift: number; blocks: ('cross' | 'handle')[] } | null {
  const n = edges.length;
  for (let shift = 0; shift < n; shift++) {
    const w = rotate(edges, shift);
    const blocks: ('cross' | 'handle')[] = [];
    let p = 0;
    let ok = true;
    while (p < n) {
      if (p + 1 < n && w[p].letter === w[p + 1].letter && w[p].dir === w[p + 1].dir) {
        blocks.push('cross');
        p += 2;
      } else if (
        p + 3 < n &&
        w[p].letter !== w[p + 1].letter &&
        w[p + 2].letter === w[p].letter &&
        w[p + 2].dir !== w[p].dir &&
        w[p + 3].letter === w[p + 1].letter &&
        w[p + 3].dir !== w[p + 1].dir
      ) {
        blocks.push('handle');
        p += 4;
      } else {
        ok = false;
        break;
      }
    }
    if (ok) return { shift, blocks };
  }
  return null;
}

type Anchor = ['before' | 'after', string];

/**
 * Run a fixed sequence of cuts on a word split into named items. Each cut joins two corners named by
 * the items beside them and glues along the letter of a named single-edge item. Returns one step per
 * cut, or null if a cut does not apply (it always does for words matching the template).
 */
function runTemplate(
  start: Item[],
  cuts: { from: Anchor; to: Anchor; glue: string }[],
  kind: MoveKind,
  title: string,
  notes: string[],
): { steps: ReductionStep[]; items: Item[] } | null {
  let items = start;
  const steps: ReductionStep[] = [];
  const fresh_: string[] = [];
  for (let c = 0; c < cuts.length; c++) {
    const { from, to, glue } = cuts[c];
    const before = flatten(items);
    const fresh = freshLetter(before);
    if (!fresh) return null;
    fresh_.push(fresh);
    const resolve = (id: string) => {
      const m = /^cut(\d)#(\d)$/.exec(id);
      return m ? `${fresh_[Number(m[1]) - 1]}#${m[2]}` : id;
    };
    const corner = ([side, id]: Anchor): number | null => {
      const k = items.findIndex((it) => it.id === resolve(id));
      return k < 0 ? null : side === 'before' ? k : (k + 1) % items.length;
    };
    const i = corner(from);
    const j = corner(to);
    const glueItem = items.find((it) => it.id === resolve(glue));
    if (i === null || j === null || !glueItem || glueItem.edges.length !== 1) return null;
    const letter = glueItem.edges[0].letter;
    const next = cutAndGlue(items, i, j, letter, fresh);
    if (!next) return null;
    const offset = (k: number) => items.slice(0, k).reduce((s, it) => s + it.edges.length, 0);
    const I = offset(i) % before.length;
    const J = offset(j) % before.length;
    steps.push({
      kind,
      title,
      note: notes[c],
      part: [c + 1, cuts.length],
      before,
      after: flatten(next),
      cut: [Math.min(I, J), Math.max(I, J)],
      glue: letter,
      fresh,
      focus: before.map((e, k) => k).filter((k) => before[k].letter === letter),
    });
    items = next;
  }
  return { steps, items };
}

/** Group a word into items around chosen edges: each chosen edge is its own item, the runs between are blocks. */
function itemsAround(edges: readonly EdgeLabel[], marks: { at: number; id: string }[], blockIds: string[]): Item[] {
  // marks must be in increasing order and marks[0].at === 0
  const items: Item[] = [];
  marks.forEach((m, k) => {
    items.push({ id: m.id, edges: [edges[m.at]] });
    const end = k + 1 < marks.length ? marks[k + 1].at : edges.length;
    items.push({ id: blockIds[k], edges: edges.slice(m.at + 1, end) });
  });
  return items;
}

/**
 * The cuts of the trade move on the template x x u v u⁻¹ v⁻¹ R (x a cross-cap, uvu⁻¹v⁻¹ a handle,
 * R the rest of the word), found by a search over all cuts. Corners are named by the items beside
 * them. Every cut is equivariant under renaming letters, so the same cuts work whatever the arrows.
 */
const TRADE_CUTS: { from: Anchor; to: Anchor; glue: string }[] = [
  { from: ['before', 'x2'], to: ['before', 'v1'], glue: 'u1' },
  { from: ['before', 'x2'], to: ['after', 'R'], glue: 'x2' },
  { from: ['before', 'v1'], to: ['after', 'R'], glue: 'v1' },
];

/**
 * Reduce a gluing word to the normal form of its surface, recording every move.
 */
export function reduceToNormalForm(input: readonly EdgeLabel[]): Reduction {
  let w: EdgeLabel[] = input.map((e) => ({ ...e }));
  const steps: ReductionStep[] = [];
  const info = analyseSurface(w);
  let complete = true;
  const push = (s: ReductionStep) => {
    steps.push(s);
    w = s.after;
  };

  // 1 and 2: cancel, and make every corner one point.
  while (w.length > 2) {
    if (steps.length > STEP_LIMIT) {
      complete = false;
      break;
    }
    const c = findCancellation(w);
    if (c >= 0) {
      const n = w.length;
      const x = w[c];
      const y = w[(c + 1) % n];
      const after = w.filter((_, k) => k !== c && k !== (c + 1) % n);
      push({
        kind: 'cancel',
        title: `Cancel ${show(x)}${show(y)}`,
        note: `The edges ${show(x)} and ${show(y)} sit side by side and point opposite ways round the boundary, so gluing them just folds the polygon shut along a seam: fold them away.`,
        before: w,
        after,
        focus: [c, (c + 1) % n],
      });
      continue;
    }
    const info0 = analyseSurface(w);
    if (info0.vertices === 1) break;
    // Eliminate a corner class other than the most common one: find a corner of that class whose
    // next corner is of another class, cut off the triangle there and glue it back along its other edge.
    const n = w.length;
    const counts = new Map<number, number>();
    info0.vertexClass.forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1));
    let target = -1;
    let fewest = Infinity;
    for (const [v, k] of counts) {
      if (k < fewest || (k === fewest && v > target)) {
        fewest = k;
        target = v;
      }
    }
    let corner = -1;
    for (let k = 0; k < n; k++) {
      if (info0.vertexClass[k] === target && info0.vertexClass[(k + 1) % n] !== target) {
        corner = k;
        break;
      }
    }
    const fresh = freshLetter(w);
    if (corner < 0 || !fresh) {
      complete = false;
      break;
    }
    // Rotate so the corner sits at 1: edges 0 (call it b) and 1 (call it a) meet there.
    const shift = (corner - 1 + n) % n;
    const rot = rotate(w, shift);
    const b = rot[0];
    const next = cutAndGlue(singles(rot), 0, 2, b.letter, fresh);
    if (!next) {
      complete = false;
      break;
    }
    const before = w;
    const unrot = (k: number) => (k + shift) % n;
    const I = unrot(0);
    const J = unrot(2);
    push({
      kind: 'one-vertex',
      title: 'Make all corners one point',
      note: `Not every corner becomes the same point of the surface yet. Cut off the triangle ${show(rot[0])}${show(rot[1])} along a new edge ${fresh} and glue it back along the other ${b.letter}: one corner of the odd class disappears.`,
      before,
      after: flatten(next),
      cut: [Math.min(I, J), Math.max(I, J)],
      glue: b.letter,
      fresh,
      focus: [unrot(0), unrot(1)],
    });
  }

  // 3: bring each cross-cap pair together.
  while (complete && w.length > 2) {
    if (steps.length > STEP_LIMIT) {
      complete = false;
      break;
    }
    const n = w.length;
    let pick: [number, number] | null = null;
    for (const [, [i, j]] of positions(w)) {
      if (w[i].dir === w[j].dir && !cyclicallyAdjacent(i, j, n)) {
        pick = [i, j];
        break;
      }
    }
    if (!pick) break;
    const [i, j] = pick;
    const fresh = freshLetter(w);
    if (!fresh) {
      complete = false;
      break;
    }
    // Rotate so the first copy is at 0; cut from the end of the first copy to the end of the second.
    const rot = rotate(w, i);
    const k = j - i;
    const next = cutAndGlue(singles(rot), 1, k + 1, w[i].letter, fresh);
    if (!next) {
      complete = false;
      break;
    }
    const I = (1 + i) % n;
    const J = (k + 1 + i) % n;
    push({
      kind: 'cross-cap',
      title: `Bring the ${w[i].letter}’s together`,
      note: `The two ${w[i].letter} edges point the same way round, a twist like a Möbius band. Cut from the end of one to the end of the other along ${fresh}, flip the piece over and glue it back along ${w[i].letter}: now ${fresh}${fresh} sit side by side, a cross-cap.`,
      before: w,
      after: flatten(next),
      cut: [Math.min(I, J), Math.max(I, J)],
      glue: w[i].letter,
      fresh,
      focus: [i, j],
    });
  }

  // 4: gather each handle a…b…a⁻¹…b⁻¹ into a block cdc⁻¹d⁻¹.
  while (complete && w.length > 2) {
    if (steps.length > STEP_LIMIT) {
      complete = false;
      break;
    }
    const n = w.length;
    const done = blockEdges(w);
    const pos = positions(w);
    let found: { a: [number, number]; b: [number, number] } | null = null;
    for (const [, pa] of pos) {
      if (done.has(pa[0]) || w[pa[0]].dir === w[pa[1]].dir) continue;
      for (const [, pb] of pos) {
        if (pb === pa || done.has(pb[0]) || w[pb[0]].dir === w[pb[1]].dir) continue;
        const [a1, a2] = pa;
        const inside = (k: number) => k > a1 && k < a2;
        if (inside(pb[0]) !== inside(pb[1])) {
          found = { a: pa, b: pb };
          break;
        }
      }
      if (found) break;
    }
    if (!found) break;
    // Rotate so a's first copy is at 0: the word reads a P b Q a′ R b′ S.
    const s0 = found.a[0];
    const rot = rotate(w, s0);
    const r = (k: number) => (k - s0 + n) % n;
    const ib = Math.min(r(found.b[0]), r(found.b[1]));
    const ib2 = Math.max(r(found.b[0]), r(found.b[1]));
    const ia2 = r(found.a[1]);
    const items = itemsAround(
      rot,
      [
        { at: 0, id: 'a1' },
        { at: ib, id: 'b1' },
        { at: ia2, id: 'a2' },
        { at: ib2, id: 'b2' },
      ],
      ['P', 'Q', 'R', 'S'],
    );
    const aL = w[found.a[0]].letter;
    const bL = w[found.b[0]].letter;
    const out = runTemplate(
      items,
      [
        { from: ['before', 'b1'], to: ['before', 'S'], glue: 'a1' },
        { from: ['before', 'S'], to: ['after', 'b2'], glue: 'b1' },
      ],
      'handle',
      `Gather the handle ${aL}, ${bL}`,
      [
        `${aL} and ${bL} interleave (${aL} … ${bL} … ${aL}⁻¹ … ${bL}⁻¹), the mark of a handle. First cut: a new edge, glued back along ${aL}.`,
        `Second cut: another new edge, glued back along ${bL}. The handle now reads as one block of four letters.`,
      ],
    );
    if (!out) {
      complete = false;
      break;
    }
    // The cuts were made on the rotated word; shift their corners back.
    for (const s of out.steps) {
      if (s === out.steps[0]) {
        s.before = w;
        if (s.cut) {
          const [p, q] = s.cut.map((k) => (k + s0) % n);
          s.cut = [Math.min(p, q), Math.max(p, q)];
        }
        s.focus = s.focus.map((k) => (k + s0) % n);
      }
      push(s);
    }
  }

  // 5: trade a cross-cap next to a handle for three cross-caps, while both kinds remain.
  while (complete && w.length > 2) {
    if (steps.length > STEP_LIMIT) {
      complete = false;
      break;
    }
    const parsed = parseBlocks(w);
    if (!parsed) {
      complete = false;
      break;
    }
    const { blocks } = parsed;
    if (!blocks.includes('cross') || !blocks.includes('handle')) break;
    // In a cyclic row of blocks of both kinds, some cross-cap comes just before a handle.
    const m = blocks.length;
    let at = -1;
    for (let k = 0; k < m && at < 0; k++) if (blocks[k] === 'cross' && blocks[(k + 1) % m] === 'handle') at = k;
    if (at < 0) {
      complete = false;
      break;
    }
    const lengths = blocks.map((b) => (b === 'cross' ? 2 : 4));
    const startAt = (parsed.shift + lengths.slice(0, at).reduce((s, x) => s + x, 0)) % w.length;
    const n = w.length;
    const rot = rotate(w, startAt);
    const items: Item[] = [
      { id: 'x1', edges: [rot[0]] },
      { id: 'x2', edges: [rot[1]] },
      { id: 'u1', edges: [rot[2]] },
      { id: 'v1', edges: [rot[3]] },
      { id: 'u2', edges: [rot[4]] },
      { id: 'v2', edges: [rot[5]] },
      { id: 'R', edges: rot.slice(6) },
    ];
    const xL = rot[0].letter;
    const out = runTemplate(
      items,
      // Found by searching the cuts that turn x x u v u⁻¹ v⁻¹ R into three cross-caps and R.
      TRADE_CUTS,
      'trade',
      'Trade a handle and a cross-cap',
      [
        `A cross-cap ${xL}${xL} sits next to a handle. On a surface with a cross-cap, a handle can be swapped for two more cross-caps. First cut, glued back along ${xL}.`,
        'Second cut: one of the handle’s letters now appears twice pointing the same way round, like a cross-cap.',
        'Third cut: three cross-caps in a row, where there was one cross-cap and a handle.',
      ],
    );
    if (!out) {
      complete = false;
      break;
    }
    for (const s of out.steps) {
      if (s === out.steps[0]) {
        s.before = w;
        if (s.cut) {
          const [p, q] = s.cut.map((k) => (k + startAt) % n);
          s.cut = [Math.min(p, q), Math.max(p, q)];
        }
        s.focus = s.focus.map((k) => (k + startAt) % n);
      }
      push(s);
    }
  }

  // 6: rotate and rename to the standard letters.
  if (complete) {
    const target = parseSurfaceWord(normalForm(info.orientable, info.genus));
    if ('edges' in target) {
      const tidy = relabel(w);
      if (tidy && !sameWord(tidy, w)) {
        push({
          kind: 'relabel',
          title: 'Rotate and rename',
          note: 'Start reading at the beginning of a block and rename the letters a, b, c, … (flipping an arrow on both copies of a letter just renames it). This is the normal form.',
          before: w,
          after: tidy,
          focus: [],
        });
      }
      if (!sameWord(w, target.edges)) complete = false;
    }
  }
  return { steps, final: w, info, complete };
}


const sameWord = (p: readonly EdgeLabel[], q: readonly EdgeLabel[]) => p.length === q.length && p.every((e, i) => e.letter === q[i].letter && e.dir === q[i].dir);

/** Rotate a word of finished blocks to start at a block and rename it to the standard letters. */
function relabel(edges: readonly EdgeLabel[]): EdgeLabel[] | null {
  if (edges.length === 2) {
    const sphere = edges[0].dir !== edges[1].dir;
    return sphere
      ? [
          { letter: 'a', dir: 1 },
          { letter: 'a', dir: -1 },
        ]
      : [
          { letter: 'a', dir: 1 },
          { letter: 'a', dir: 1 },
        ];
  }
  const parsed = parseBlocks(edges);
  if (!parsed) return null;
  const w = rotate(edges, parsed.shift);
  const names = new Map<string, { letter: string; flip: boolean }>();
  for (const e of w) {
    if (!names.has(e.letter)) names.set(e.letter, { letter: ALPHABET[names.size], flip: e.dir === -1 });
  }
  return w.map((e) => {
    const m = names.get(e.letter)!;
    return { letter: m.letter, dir: (m.flip ? -e.dir : e.dir) as 1 | -1 };
  });
}

// ─── connected sum ──────────────────────────────────────────────────────────────────────────────

/**
 * The connected sum of two surfaces: cut a small disc out of each and join them along the circles.
 * On words, write one after the other with the second word's letters renamed. Null if the two
 * words need more than 26 letters between them.
 */
export function connectedSum(p: readonly EdgeLabel[], q: readonly EdgeLabel[]): EdgeLabel[] | null {
  const used = new Set(p.map((e) => e.letter));
  const free = ALPHABET.split('').filter((c) => !used.has(c));
  const rename = new Map<string, string>();
  for (const e of q) {
    if (!rename.has(e.letter)) {
      const c = free.shift();
      if (!c) return null;
      rename.set(e.letter, c);
    }
  }
  return [...p.map((e) => ({ ...e })), ...q.map((e) => ({ letter: rename.get(e.letter)!, dir: e.dir }))];
}

// ─── polygon geometry for drawing ───────────────────────────────────────────────────────────────

export type Pt = [number, number];

export interface PolygonEdge {
  start: Pt;
  end: Pt;
  /** Control point of a quadratic curve (the chord midpoint for straight edges; bulged for a two-sided polygon). */
  control: Pt;
  /** The point halfway along the edge. */
  mid: Pt;
  /** Unit tangent at the midpoint, in the direction round the boundary (anticlockwise). */
  tangent: Pt;
  /** Unit normal pointing out of the polygon at the midpoint. */
  normal: Pt;
}

/**
 * A regular polygon with `n` sides on the unit circle, y up, corners anticlockwise with edge 0 along
 * the bottom (so a square has corners (∓, −) first). A two-sided polygon is drawn as a lens whose
 * edges bulge out. Returns null for n < 2.
 */
export function polygonLayout(n: number): { corners: Pt[]; edges: PolygonEdge[] } | null {
  if (!Number.isInteger(n) || n < 2) return null;
  const corners: Pt[] = Array.from({ length: n }, (_, k) => {
    const t = -Math.PI / 2 - Math.PI / n + (2 * Math.PI * k) / n;
    return [Math.cos(t), Math.sin(t)];
  });
  const edges: PolygonEdge[] = corners.map((start, k) => {
    const end = corners[(k + 1) % n];
    const chordMid: Pt = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2];
    let dx = end[0] - start[0];
    let dy = end[1] - start[1];
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    // Outward normal of an anticlockwise boundary: the tangent turned clockwise.
    const normal: Pt = [dy, -dx];
    const bulge = n === 2 ? 1.1 : 0;
    const control: Pt = [chordMid[0] + normal[0] * bulge, chordMid[1] + normal[1] * bulge];
    const mid: Pt = [0.25 * start[0] + 0.5 * control[0] + 0.25 * end[0], 0.25 * start[1] + 0.5 * control[1] + 0.25 * end[1]];
    return { start, end, control, mid, tangent: [dx, dy], normal };
  });
  return { corners, edges };
}

// ─── walking off an edge ────────────────────────────────────────────────────────────────────────

export interface Crossing {
  /** The partner edge, where the walker comes back in. */
  edge: number;
  /** Where along the partner edge, as a fraction from its start corner (in boundary order). */
  s: number;
  /** True if the walker comes back mirrored (the two arrows point the same way round the boundary). */
  mirrored: boolean;
  /** Maps a vector given as (along the exit edge, out of the exit edge) to (along, out of) the entry edge. */
  along: number;
  out: number;
}

/**
 * A walker leaves the polygon through edge `i`, at fraction s along it (in boundary order), moving
 * with components (along, out) relative to that edge: `along` in the boundary direction and `out`
 * outward. Gluing matches the arrows, so it comes back through the partner edge at the matching
 * point, with its along-component carried by the arrows and its outward motion now inward.
 * Returns null if the edge has no partner or the input is not finite.
 */
export function crossEdge(edges: readonly EdgeLabel[], i: number, s: number, along: number, out: number): Crossing | null {
  if (!Number.isInteger(i) || i < 0 || i >= edges.length || ![s, along, out].every(Number.isFinite)) return null;
  const j = edges.findIndex((e, k) => k !== i && e.letter === edges[i].letter);
  if (j < 0) return null;
  const di = edges[i].dir;
  const dj = edges[j].dir;
  const c = Math.max(0, Math.min(1, s));
  const t = di === 1 ? c : 1 - c; // fraction along the arrow
  const s2 = dj === 1 ? t : 1 - t;
  return { edge: j, s: s2, mirrored: di === dj, along: along * di * dj, out: -out };
}
