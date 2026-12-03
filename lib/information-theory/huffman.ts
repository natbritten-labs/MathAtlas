/**
 * Huffman coding and source-coding utilities.
 *
 * Pure TypeScript, no dependencies. The algorithm is the classic bottom-up
 * tree construction: pop the two lowest-probability nodes, merge them under a
 * new internal node, push back. Repeat until one root remains. Reading the
 * tree top-down gives prefix-free codes whose average length is within one
 * bit of the source entropy (Shannon's source-coding theorem).
 */

/** A node in the Huffman tree. Internal nodes have left/right children; leaves
 * carry a `symbol`. The `prob` is the sum of leaf probabilities below. */
export interface HuffmanNode {
  id: number;
  symbol?: string;
  prob: number;
  left?: HuffmanNode;
  right?: HuffmanNode;
}

/** A single step in the Huffman build: which nodes were merged, into what. */
interface HuffmanStep {
  /** Snapshot of the priority queue before the merge (sorted ascending). */
  queue: HuffmanNode[];
  /** The two nodes that were popped and merged this step. */
  left: HuffmanNode;
  right: HuffmanNode;
  /** The newly created parent node (with prob = left.prob + right.prob). */
  merged: HuffmanNode;
}

/** Result of building a Huffman tree end-to-end. */
interface HuffmanResult {
  root: HuffmanNode | null;
  steps: HuffmanStep[];
  /** Codeword for every input symbol (empty string for the trivial 1-symbol case). */
  codes: Record<string, string>;
}

let nodeIdCounter = 0;
function nextId(): number {
  return ++nodeIdCounter;
}

/**
 * Build a Huffman tree from a list of (symbol, probability) pairs.
 *
 * The algorithm is deterministic given a stable sort: ties are broken by
 * insertion order (older nodes first, so leaves come before internals of the
 * same probability — produces the canonical "balanced" tree humans draw).
 */
export function buildHuffman(
  symbols: { symbol: string; prob: number }[]
): HuffmanResult {
  if (symbols.length === 0) {
    return { root: null, steps: [], codes: {} };
  }

  // Initial leaf nodes
  const queue: HuffmanNode[] = symbols.map((s) => ({
    id: nextId(),
    symbol: s.symbol,
    prob: s.prob,
  }));

  const steps: HuffmanStep[] = [];

  // Edge case: only one symbol. Assign code "0" by convention.
  if (queue.length === 1) {
    const root = queue[0];
    return { root, steps: [], codes: { [root.symbol!]: '0' } };
  }

  while (queue.length > 1) {
    // Sort ascending by probability (stable). Smallest two go first.
    queue.sort((a, b) => a.prob - b.prob);
    const queueSnapshot = queue.slice();
    const left = queue.shift()!;
    const right = queue.shift()!;
    const merged: HuffmanNode = {
      id: nextId(),
      prob: left.prob + right.prob,
      left,
      right,
    };
    steps.push({ queue: queueSnapshot, left, right, merged });
    queue.push(merged);
  }

  const root = queue[0];
  const codes = readCodes(root);
  return { root, steps, codes };
}

/**
 * Walk a Huffman tree and emit { symbol -> bitstring } codewords.
 * Convention: left = '0', right = '1'.
 */
export function readCodes(root: HuffmanNode | null): Record<string, string> {
  const codes: Record<string, string> = {};
  if (!root) return codes;
  function walk(node: HuffmanNode, code: string) {
    if (node.symbol !== undefined) {
      codes[node.symbol] = code === '' ? '0' : code;
      return;
    }
    if (node.left) walk(node.left, code + '0');
    if (node.right) walk(node.right, code + '1');
  }
  walk(root, '');
  return codes;
}

/**
 * Average code length L = Σ p_i ℓ_i.
 *
 * By Shannon's source-coding theorem, L ≥ H(X) for any uniquely-decodable
 * code, and Huffman achieves L < H(X) + 1.
 */
export function averageCodeLength(
  codes: Record<string, string>,
  probs: { symbol: string; prob: number }[]
): number {
  let L = 0;
  for (const { symbol, prob } of probs) {
    const code = codes[symbol];
    if (code) L += prob * code.length;
  }
  return L;
}

/**
 * Kraft sum Σ 2^(-ℓ_i). For any prefix code this is ≤ 1, with equality iff
 * the binary tree is "full" (every internal node has two children). The sum
 * is also a feasibility test: for any list of codeword lengths satisfying
 * Σ 2^(-ℓ_i) ≤ 1, a prefix code with those lengths exists.
 */
export function kraftSum(lengths: number[]): number {
  let s = 0;
  for (const L of lengths) s += Math.pow(2, -L);
  return s;
}

/**
 * Fixed-length code length per symbol: ⌈log₂ k⌉ bits.
 * The naive baseline every variable-length scheme has to beat.
 */
export function fixedLengthBits(k: number): number {
  if (k <= 1) return 1;
  return Math.ceil(Math.log2(k));
}

/**
 * Encode a stream of symbols using the given codebook. Unknown symbols are
 * silently skipped (caller's responsibility to supply a complete book).
 */
export function encodeStream(
  stream: string[],
  codes: Record<string, string>
): string {
  let out = '';
  for (const s of stream) {
    const c = codes[s];
    if (c !== undefined) out += c;
  }
  return out;
}

/**
 * Compute the depth of a Huffman tree (longest root-to-leaf path).
 * Used by the layout for sizing the visual tree.
 */
export function treeDepth(root: HuffmanNode | null): number {
  if (!root) return 0;
  if (root.symbol !== undefined) return 1;
  return 1 + Math.max(treeDepth(root.left ?? null), treeDepth(root.right ?? null));
}

/**
 * Collect all leaves of a Huffman tree (the encoded symbols), in left-to-right
 * order. The order matches a pre-order traversal taking left before right.
 */
export function leaves(root: HuffmanNode | null): HuffmanNode[] {
  const out: HuffmanNode[] = [];
  if (!root) return out;
  function walk(n: HuffmanNode) {
    if (n.symbol !== undefined) {
      out.push(n);
      return;
    }
    if (n.left) walk(n.left);
    if (n.right) walk(n.right);
  }
  walk(root);
  return out;
}
