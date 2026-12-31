/**
 * A hanging mobile made from a Huffman tree.
 *
 * Every letter of a message is a plate whose weight is how often the letter occurs. Every rod
 * carries two things and hangs from the point where they balance, so its arms are in inverse
 * proportion to the two weights (rods and wires are taken as weightless).
 *
 * Lengths are in units where the plates of a whole message have a total area of 1.
 */
import { averageCodeLength, buildHuffman, fixedLengthBits, type HuffmanNode } from './huffman';
import { entropy } from './entropy';

/** The letters A to Z of a message, without accents. Everything else is left out. */
export function plainLetters(message: string): string {
  return message.normalize('NFD').toUpperCase().replace(/[^A-Z]/g, '');
}

export interface MessageCode {
  letters: string;
  /** How often each letter occurs, in alphabetical order. The `prob` of the tree is this count too. */
  counts: { symbol: string; prob: number }[];
  root: HuffmanNode;
  /** The joined pairs, in the order in which they were joined */
  joins: HuffmanNode[];
  codes: Record<string, string>;
  /** Code digits a letter: on average, with codes of equal length, and the least on average (entropy) */
  average: number;
  equal: number;
  floor: number;
}

/** The best code for a message, or null when it has no letters */
export function codeMessage(message: string): MessageCode | null {
  const letters = plainLetters(message);
  if (!letters) return null;
  const tally = new Map<string, number>();
  for (const c of letters) tally.set(c, (tally.get(c) ?? 0) + 1);
  const counts = [...tally].map(([symbol, prob]) => ({ symbol, prob })).sort((a, b) => (a.symbol < b.symbol ? -1 : 1));
  // Whole counts instead of fractions, so that ties are ties
  const { root, steps, codes } = buildHuffman(counts);
  const shares = counts.map(({ symbol, prob }) => ({ symbol, prob: prob / letters.length }));
  return {
    letters, counts, root: root!, joins: steps.map((s) => s.merged), codes,
    average: averageCodeLength(codes, shares),
    equal: fixedLengthBits(counts.length),
    floor: Math.abs(entropy(shares.map((s) => s.prob))),
  };
}

/** Read a string of 0s and 1s by walking down the tree, starting again at the top after each letter */
export function decode(bits: string, root: HuffmanNode): string {
  if (root.symbol !== undefined) return root.symbol.repeat(bits.length);
  let [out, at] = ['', root];
  for (const b of bits) {
    at = b === '0' ? at.left! : at.right!;
    if (at.symbol !== undefined) { out += at.symbol; at = root; }
  }
  return out;
}

/** Distances from the point where a rod hangs to its two ends */
export function balance(left: number, right: number, length: number): [number, number] {
  return [(length * right) / (left + right), (length * left) / (left + right)];
}

/** Area and centre of area of a flat shape, from the points round its edge */
export function centreOfArea(edge: [number, number][]): { area: number; x: number; y: number } {
  let [area, x, y] = [0, 0, 0];
  edge.forEach(([x0, y0], i) => {
    const [x1, y1] = edge[(i + 1) % edge.length];
    const twice = x0 * y1 - x1 * y0;
    area += twice / 2;
    x += ((x0 + x1) * twice) / 6;
    y += ((y0 + y1) * twice) / 6;
  });
  return { area: Math.abs(area), x: x / area, y: y / area };
}

/** The farthest a plate reaches from the line of its wire, and its height */
export interface PlateSize { half: number; tall: number }

export interface Hung {
  node: HuffmanNode;
  parent: Hung | null;
  /** −1 at the left end of the parent's rod (a 0), 1 at the right end (a 1) */
  side: -1 | 0 | 1;
  depth: number;
  /** The wire above it */
  wire: number;
  arms: [number, number] | null;
  /** How far the middle of the rod stands above its ends */
  bow: number;
  children: [Hung, Hung] | null;
}

export interface Mobile {
  top: Hung;
  /** Everything, from the top down: each piece after the rod that carries it */
  pieces: Hung[];
  /** The farthest anything gets from the line of the top wire, whichever way the rods turn */
  reach: number;
  /** The farthest anything hangs below the end of the top wire */
  drop: number;
}

interface Shape {
  reach: number;
  /** How far it goes to the left and right while all its rods lie in one plane */
  sides: [number, number];
  drop: number;
  length: number;
  wires: [number, number];
  below: [Shape, Shape] | null;
}

const BOW = 0.035;
/** Shapes kept for each piece while searching: enough to choose from, few enough to be quick */
const KEEP = 40;

/** Keep the shapes that no other shape beats in both directions, thinned out evenly */
function best(shapes: Shape[]): Shape[] {
  shapes.sort((a, b) => a.reach - b.reach || a.drop - b.drop);
  const front: Shape[] = [];
  for (const s of shapes) if (!front.length || s.drop < front[front.length - 1].drop - 1e-9) front.push(s);
  if (front.length <= KEEP) return front;
  return Array.from({ length: KEEP }, (_, i) => front[Math.round((i * (front.length - 1)) / (KEEP - 1))]);
}

/**
 * Hang the tree so that nothing can touch, whatever way every rod and plate turns on its wire.
 *
 * Turning, a piece stays inside an upright drum round its wire. Two pieces on one rod either hang
 * side by side, with room for both drums, or one hangs wholly below the other, and then only its
 * wire has to clear the drum of the upper one. All good combinations are worked out from the
 * bottom up, and the one that can be drawn largest in a frame of the given `aspect` is taken.
 */
export function hangMobile(root: HuffmanNode, size: (symbol: string) => PlateSize, aspect: number, gap = 0.03): Mobile {
  const shapes = (node: HuffmanNode): Shape[] => {
    if (node.symbol !== undefined) {
      const { half, tall } = size(node.symbol);
      return [{ reach: half, sides: [half, half], drop: tall, length: 0, wires: [0, 0], below: null }];
    }
    const [a, b] = [shapes(node.left!), shapes(node.right!)];
    const [wa, wb] = [node.left!.prob, node.right!.prob];
    const out: Shape[] = [];
    const add = (l: Shape, r: Shape, length: number, wires: [number, number]) => {
      const [left, right] = balance(wa, wb, length);
      const bow = BOW * length;
      out.push({ reach: Math.max(left + l.reach, right + r.reach), sides: [Math.max(left + l.sides[0], r.sides[0] - right), Math.max(right + r.sides[1], l.sides[1] - left)], drop: bow + Math.max(wires[0] + l.drop, wires[1] + r.drop), length, wires, below: [l, r] });
    };
    for (const l of a) for (const r of b) {
      add(l, r, l.reach + r.reach + gap, [2 * gap, 2 * gap]);
      const [low, high] = [2 * gap + r.drop + gap, 2 * gap + l.drop + gap];
      // A single letter never hangs below a whole branch: common letters belong near the top
      for (const stretch of [1, 1.6]) {
        if (l.below || !r.below) add(l, r, (r.reach + gap) * stretch, [low, 2 * gap]);
        if (r.below || !l.below) add(l, r, (l.reach + gap) * stretch, [2 * gap, high]);
      }
    }
    return best(out);
  };
  const room = (s: Shape) => Math.min(aspect / (s.sides[0] + s.sides[1]), 1 / s.drop);
  const shape = shapes(root).reduce((a, b) => (room(b) > room(a) * 1.0001 ? b : a));
  const pieces: Hung[] = [];
  const hang = (node: HuffmanNode, s: Shape, parent: Hung | null, side: -1 | 0 | 1, wire: number): Hung => {
    const piece: Hung = {
      node, parent, side, wire, depth: parent ? parent.depth + 1 : 0, bow: BOW * s.length, children: null,
      arms: s.below ? balance(node.left!.prob, node.right!.prob, s.length) : null,
    };
    pieces.push(piece);
    if (s.below) piece.children = [hang(node.left!, s.below[0], piece, -1, s.wires[0]), hang(node.right!, s.below[1], piece, 1, s.wires[1])];
    return piece;
  };
  return { top: hang(root, shape, null, 0, 0), pieces, reach: shape.reach, drop: shape.drop };
}

