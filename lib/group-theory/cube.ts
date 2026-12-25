/**
 * The cube puzzle, worked out from its geometry alone. The 54 stickers are places in space: a small
 * cube at (x, y, z), each coordinate −1, 0 or 1, and the direction the sticker faces. Turning a face
 * moves the stickers of one layer, and that is the whole definition of a move. Products are read
 * from left to right, as cube players write them: R U is R first.
 */
import { compose, composeAll, cycles, identity, inverse, lcm, type Perm } from './perm';
import { StabiliserChain } from './chain';

type Int3 = readonly [number, number, number];

export const FACES = ['U', 'R', 'F', 'D', 'L', 'B'] as const;
export type Face = (typeof FACES)[number];
/** x to the right, y up, z towards the reader. */
export const NORMAL: Record<Face, Int3> = { U: [0, 1, 0], D: [0, -1, 0], R: [1, 0, 0], L: [-1, 0, 0], F: [0, 0, 1], B: [0, 0, -1] };

/** A quarter-turn about a face's normal, clockwise when you look at that face. */
export function spin(v: Int3, face: Face): Int3 {
  const n = NORMAL[face];
  const d = v[0] * n[0] + v[1] * n[1] + v[2] * n[2];
  // Clockwise from outside is −90° about the normal: v ↦ (v·n)n − n × v for the part across it.
  return [d * n[0] - (n[1] * v[2] - n[2] * v[1]) + 0, d * n[1] - (n[2] * v[0] - n[0] * v[2]) + 0, d * n[2] - (n[0] * v[1] - n[1] * v[0]) + 0];
}

export interface Sticker {
  at: Int3;
  facing: Int3;
  face: Face;
}
/** The 48 stickers that move come first, then the six centres. */
export const STICKERS: readonly Sticker[] = (() => {
  const all: Sticker[] = [];
  for (const face of FACES) {
    const n = NORMAL[face];
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
      if (x * n[0] + y * n[1] + z * n[2] === 1) all.push({ at: [x, y, z], facing: n, face });
    }
  }
  const isCentre = (s: Sticker) => s.at.every((v, i) => v === s.facing[i]);
  return [...all.filter((s) => !isCentre(s)), ...all.filter(isCentre)];
})();
const place = (at: Int3, facing: Int3) => `${at.join()}|${facing.join()}`;
const INDEX = new Map(STICKERS.map((s, i) => [place(s.at, s.facing), i]));

/** Where each of the 48 moving stickers goes when a face is turned a quarter clockwise. */
export const TURN = Object.fromEntries(FACES.map((face) => {
  const n = NORMAL[face];
  return [face, STICKERS.slice(0, 48).map(({ at, facing }, i) => {
    if (at[0] * n[0] + at[1] * n[1] + at[2] * n[2] !== 1) return i;
    return INDEX.get(place(spin(at, face), spin(facing, face)))!;
  })];
})) as Record<Face, number[]>;

export const SOLVED: Perm = identity(48);

/* ---------------------------------------------------------------------- moves */

/** A move: a face and how many clockwise quarter-turns, 1 to 3. */
export interface Move {
  face: Face;
  quarters: 1 | 2 | 3;
}
export const moveText = (m: Move) => m.face + ['', '', '2', '′'][m.quarters];
export const movesText = (ms: readonly Move[]) => ms.map(moveText).join(' ');
export const movePerm = (m: Move): number[] => composeAll(48, Array.from({ length: m.quarters }, () => TURN[m.face]));
export const invertMoves = (ms: readonly Move[]): Move[] => [...ms].reverse().map((m) => ({ face: m.face, quarters: (4 - m.quarters) as 1 | 2 | 3 }));
export const doMoves = (ms: readonly Move[], from: Perm = SOLVED): number[] => ms.reduce<number[]>((p, m) => compose(p, movePerm(m)), [...from]);

export const MAX_MOVES = 60;
/** Read moves such as "R U R' U2". Lower case is refused, because players use it for other moves. */
export function parseMoves(text: string): { moves: Move[] } | { error: string } {
  const s = text.replace(/[’`′]/g, "'").replace(/\s+/g, '');
  const moves: Move[] = [];
  let i = 0;
  while (i < s.length) {
    const face = s[i++];
    if (!(FACES as readonly string[]).includes(face)) return { error: `“${face}” is not a face. Use U, D, L, R, F and B.` };
    let quarters = 1;
    if (s[i] === '2' || s[i] === '3') quarters = Number(s[i++]);
    if (s[i] === "'") {
      quarters = 4 - quarters;
      i++;
    }
    moves.push({ face: face as Face, quarters: quarters as 1 | 2 | 3 });
    if (moves.length > MAX_MOVES) return { error: `Keep it to ${MAX_MOVES} moves.` };
  }
  return { moves };
}

export function scramble(random: () => number, length = 25): Move[] {
  const out: Move[] = [];
  while (out.length < length) {
    const face = FACES[Math.floor(random() * 6) % 6];
    const last = out.at(-1)?.face;
    const before = out.at(-2)?.face;
    const opposite = (a?: Face, b?: Face) => !!a && !!b && NORMAL[a].every((v, i) => v === -NORMAL[b][i]);
    if (face === last || (face === before && opposite(face, last))) continue;
    out.push({ face, quarters: (1 + (Math.floor(random() * 3) % 3)) as 1 | 2 | 3 });
  }
  return out;
}

/* --------------------------------------------------------------------- pieces */

/** The pieces that move: 8 corners of three stickers and 12 edges of two. */
export interface Piece {
  at: Int3;
  stickers: number[];
}
/**
 * The stickers of a piece are listed from its reference sticker, going clockwise when seen from
 * outside. For a corner the reference is the one facing up or down; for an edge likewise, or the
 * one facing front or back if it has neither.
 */
export const CORNERS: readonly Piece[] = ([[1, 1, 1], [-1, 1, 1], [-1, 1, -1], [1, 1, -1], [1, -1, 1], [-1, -1, 1], [-1, -1, -1], [1, -1, -1]] as Int3[]).map((at) => {
  const y: Int3 = [0, at[1], 0];
  const x: Int3 = [at[0], 0, 0];
  const z: Int3 = [0, 0, at[2]];
  // Clockwise from outside: the determinant of (first, second, third) is negative.
  const [b, c] = at[0] * at[1] * at[2] > 0 ? [x, z] : [z, x];
  return { at, stickers: [y, b, c].map((f) => INDEX.get(place(at, f))!) };
});
export const EDGES: readonly Piece[] = ([[1, 1, 0], [0, 1, 1], [-1, 1, 0], [0, 1, -1], [1, -1, 0], [0, -1, 1], [-1, -1, 0], [0, -1, -1], [1, 0, 1], [-1, 0, 1], [-1, 0, -1], [1, 0, -1]] as Int3[]).map((at) => {
  const facings = ([[0, at[1], 0], [0, 0, at[2]], [at[0], 0, 0]] as Int3[]).filter((f) => f.some((v) => v !== 0));
  return { at, stickers: facings.map((f) => INDEX.get(place(at, f))!) };
});

export interface Pieces {
  /** In place i sits corner cp[i], twisted clockwise co[i] times. */
  cp: number[];
  co: number[];
  ep: number[];
  eo: number[];
}
/** Read the pieces off a sticker permutation, which sends the sticker from place i to place p[i]. */
export function toPieces(p: Perm): Pieces | null {
  const from = inverse(p);
  const read = (pieces: readonly Piece[], size: number) => {
    const which: number[] = [];
    const twist: number[] = [];
    for (const { stickers } of pieces) {
      const came = stickers.map((s) => from[s]);
      const k = pieces.findIndex((q) => q.stickers.includes(came[0]));
      if (k < 0) return null;
      const t = came.indexOf(pieces[k].stickers[0]);
      if (t < 0 || came.some((s, i) => s !== pieces[k].stickers[(i - t + size) % size])) return null;
      which.push(k);
      twist.push(t);
    }
    return { which, twist };
  };
  const c = read(CORNERS, 3);
  const e = read(EDGES, 2);
  return c && e && { cp: c.which, co: c.twist, ep: e.which, eo: e.twist };
}
export function fromPieces({ cp, co, ep, eo }: Pieces): number[] {
  const p = identity(48);
  const write = (pieces: readonly Piece[], which: number[], twist: number[], size: number) => pieces.forEach(({ stickers }, i) => {
    const home = pieces[which[i]].stickers;
    stickers.forEach((s, k) => (p[home[(k - twist[i] + size) % size]] = s));
  });
  write(CORNERS, cp, co, 3);
  write(EDGES, ep, eo, 2);
  return p;
}

/**
 * The three things no sequence of turns can change. Taking the puzzle apart and putting it together
 * at random gets each of them right one time in three, two and two: one time in twelve.
 */
export function faults(q: Pieces): { corners: number; edges: number; parity: number } {
  const swaps = (p: number[]) => cycles(p).reduce((s, c) => s + c.length - 1, 0) % 2;
  return { corners: q.co.reduce((a, b) => a + b, 0) % 3, edges: q.eo.reduce((a, b) => a + b, 0) % 2, parity: (swaps(q.cp) + swaps(q.ep)) % 2 };
}
export const canBeSolved = (q: Pieces) => {
  const f = faults(q);
  return f.corners === 0 && f.edges === 0 && f.parity === 0;
};

/** Pieces that a permutation does not leave exactly as they were, and how they move among one another. */
export function pieceCycles(p: Perm): { corners: number[][]; edges: number[][]; twisted: number[]; flipped: number[]; order: number } {
  const q = toPieces(p)!;
  return {
    corners: cycles(inverse(q.cp)),
    edges: cycles(inverse(q.ep)),
    twisted: q.co.flatMap((t, i) => (t && q.cp[i] === i ? [i] : [])),
    flipped: q.eo.flatMap((t, i) => (t && q.ep[i] === i ? [i] : [])),
    order: cycles(p).reduce((m, c) => lcm(m, c.length), 1),
  };
}

/** The group generated by some of the moves. */
export const groupOf = (moves: readonly Move[]) => new StabiliserChain(48, moves.map(movePerm));
export const CUBE_ORDER = 43_252_003_274_489_856_000n;
