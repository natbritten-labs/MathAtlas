/**
 * Binary search trees with integer keys: the plain tree, the AVL tree (Adelson-Velsky and Landis,
 * 1962) and the left-leaning red–black tree (Sedgewick, 2008). Every operation can record frames,
 * whole-tree snapshots after each comparison, rotation or recolouring, so the demos can step
 * through it. Keys are unique (the trees are sets).
 *
 * The recursive operations take the parent and the side of the subtree they work on, and write a
 * rotated subtree back into its parent at once, so a snapshot taken mid-operation shows the whole
 * tree as it really is at that moment.
 */

export interface TreeNode {
  key: number;
  left: TreeNode | null;
  right: TreeNode | null;
  /** AVL: height of the subtree (a leaf has height 1). */
  height: number;
  /** Red–black: the colour of the link from the parent (true = red). */
  red: boolean;
}

export type TreeKind = 'bst' | 'avl' | 'llrb';

export interface Frame {
  root: TreeNode | null;
  /** Keys to highlight. */
  focus: number[];
  kind: 'compare' | 'insert' | 'delete' | 'rotate' | 'flip' | 'replace' | 'found' | 'missing' | 'done';
  note: string;
}

type Side = 'left' | 'right';
type Holder = { left: TreeNode | null; right: TreeNode | null };

const MAX_FRAMES = 600;

function newNode(key: number, red = false): TreeNode {
  return { key, left: null, right: null, height: 1, red };
}

export function cloneTree(n: TreeNode | null): TreeNode | null {
  if (!n) return null;
  return { key: n.key, height: n.height, red: n.red, left: cloneTree(n.left), right: cloneTree(n.right) };
}

class Recorder {
  frames: Frame[] = [];
  constructor(
    private holder: Holder,
    private on: boolean,
  ) {}
  snap(kind: Frame['kind'], note: string, focus: number[] = []) {
    if (!this.on || this.frames.length >= MAX_FRAMES) return;
    this.frames.push({ root: cloneTree(this.holder.left), focus, kind, note });
  }
}

// ---------------------------------------------------------------------------------------------
// Measurements and checks
// ---------------------------------------------------------------------------------------------

export function height(n: TreeNode | null): number {
  return n ? 1 + Math.max(height(n.left), height(n.right)) : 0;
}

export function size(n: TreeNode | null): number {
  return n ? 1 + size(n.left) + size(n.right) : 0;
}

export function inOrder(n: TreeNode | null, out: number[] = []): number[] {
  if (n) {
    inOrder(n.left, out);
    out.push(n.key);
    inOrder(n.right, out);
  }
  return out;
}

/** Depth of every key (root at depth 0). */
export function depths(n: TreeNode | null, d = 0, out = new Map<number, number>()): Map<number, number> {
  if (n) {
    out.set(n.key, d);
    depths(n.left, d + 1, out);
    depths(n.right, d + 1, out);
  }
  return out;
}

/** The search-tree property: every key in a left subtree is smaller, every key in a right subtree larger. */
export function isSearchTree(n: TreeNode | null, lo = -Infinity, hi = Infinity): boolean {
  if (!n) return true;
  if (!(n.key > lo && n.key < hi)) return false;
  return isSearchTree(n.left, lo, n.key) && isSearchTree(n.right, n.key, hi);
}

/** AVL: stored heights are right and the two subtrees of every node differ in height by at most one. */
export function isAvl(n: TreeNode | null): boolean {
  if (!n) return true;
  const hl = height(n.left);
  const hr = height(n.right);
  return n.height === 1 + Math.max(hl, hr) && Math.abs(hl - hr) <= 1 && isAvl(n.left) && isAvl(n.right);
}

/** The number of black links on every path from n down to a null link, or −1 if paths disagree. */
function blackHeight(n: TreeNode | null): number {
  if (!n) return 0;
  const l = blackHeight(n.left);
  const r = blackHeight(n.right);
  if (l < 0 || r < 0 || l !== r) return -1;
  return l + (n.red ? 0 : 1);
}

/** Left-leaning red–black rules: black root, no red right links, no two reds in a row, the same black count on every path. */
export function llrbViolations(root: TreeNode | null): string[] {
  const out: string[] = [];
  if (root && root.red) out.push('the root is red');
  const walk = (n: TreeNode | null) => {
    if (!n) return;
    if (n.right?.red) out.push(`${n.right.key} is a red right child`);
    if (n.red && n.left?.red) out.push(`${n.key} and ${n.left.key} are red in a row`);
    walk(n.left);
    walk(n.right);
  };
  walk(root);
  if (blackHeight(root) < 0) out.push('paths have different numbers of black links');
  return out;
}

export function isLlrb(root: TreeNode | null): boolean {
  return isSearchTree(root) && llrbViolations(root).length === 0;
}

export function blackHeightOf(root: TreeNode | null): number {
  return blackHeight(root);
}

// ---------------------------------------------------------------------------------------------
// Rotations
// ---------------------------------------------------------------------------------------------

const h = (n: TreeNode | null) => (n ? n.height : 0);
const fix = (n: TreeNode) => {
  n.height = 1 + Math.max(h(n.left), h(n.right));
};
const isRed = (n: TreeNode | null) => !!n && n.red;

/** Rotate right: the left child becomes the subtree's root. Colours move as in a red–black tree. */
function rotateRight(n: TreeNode): TreeNode {
  const x = n.left!;
  n.left = x.right;
  x.right = n;
  x.red = n.red;
  n.red = true;
  fix(n);
  fix(x);
  return x;
}

function rotateLeft(n: TreeNode): TreeNode {
  const x = n.right!;
  n.right = x.left;
  x.left = n;
  x.red = n.red;
  n.red = true;
  fix(n);
  fix(x);
  return x;
}

// AVL rotations keep colours irrelevant; reuse the same pointer moves.
function avlRotate(n: TreeNode, dir: Side): TreeNode {
  const red = n.red;
  const r = dir === 'left' ? rotateLeft(n) : rotateRight(n);
  r.red = red;
  (dir === 'left' ? r.left! : r.right!).red = false;
  return r;
}

// ---------------------------------------------------------------------------------------------
// Operations
// ---------------------------------------------------------------------------------------------

export interface OpOutcome {
  root: TreeNode | null;
  frames: Frame[];
  /** True if the tree changed (a new key, or a deleted one). */
  changed: boolean;
  /** Keys compared on the way down. */
  comparisons: number;
  rotations: number;
}

/** Search for a key, recording the path. */
export function search(root: TreeNode | null, key: number, record = true): { found: boolean; path: number[]; frames: Frame[] } {
  const frames: Frame[] = [];
  const path: number[] = [];
  let n = root;
  while (n) {
    path.push(n.key);
    if (key === n.key) {
      if (record) frames.push({ root, focus: [n.key], kind: 'found', note: `Found ${key} after ${path.length} comparison${path.length === 1 ? '' : 's'}.` });
      return { found: true, path, frames };
    }
    if (record) frames.push({ root, focus: [n.key], kind: 'compare', note: `${key} ${key < n.key ? '<' : '>'} ${n.key}: go ${key < n.key ? 'left' : 'right'}.` });
    n = key < n.key ? n.left : n.right;
  }
  if (record) frames.push({ root, focus: [], kind: 'missing', note: `Fell off the tree: ${key} is not there (${path.length} comparison${path.length === 1 ? '' : 's'}).` });
  return { found: false, path, frames };
}

/** Insert `key` into a tree of the given kind. The input tree is not modified. */
export function insert(kind: TreeKind, root: TreeNode | null, key: number, record = true): OpOutcome {
  const holder: Holder = { left: cloneTree(root), right: null };
  const rec = new Recorder(holder, record);
  let comparisons = 0;
  let rotations = 0;
  let changed = false;

  const rebalanceAvl = (p: Holder | TreeNode, side: Side) => {
    const n = p[side]!;
    fix(n);
    const bf = h(n.left) - h(n.right);
    if (bf > 1) {
      if (h(n.left!.left) < h(n.left!.right)) {
        n.left = avlRotate(n.left!, 'left');
        rotations++;
        rec.snap('rotate', `${n.key}'s left subtree leans right: rotate it left first (a double rotation).`, [n.left.key]);
      }
      p[side] = avlRotate(n, 'right');
      rotations++;
      rec.snap('rotate', `${n.key} is out of balance (left side ${bf} taller): rotate right.`, [p[side]!.key, n.key]);
    } else if (bf < -1) {
      if (h(n.right!.right) < h(n.right!.left)) {
        n.right = avlRotate(n.right!, 'right');
        rotations++;
        rec.snap('rotate', `${n.key}'s right subtree leans left: rotate it right first (a double rotation).`, [n.right.key]);
      }
      p[side] = avlRotate(n, 'left');
      rotations++;
      rec.snap('rotate', `${n.key} is out of balance (right side ${-bf} taller): rotate left.`, [p[side]!.key, n.key]);
    }
  };

  const fixUpLlrb = (p: Holder | TreeNode, side: Side) => {
    let n = p[side]!;
    if (isRed(n.right) && !isRed(n.left)) {
      n = rotateLeft(n);
      p[side] = n;
      rotations++;
      rec.snap('rotate', `A red link leans right at ${n.left!.key}: rotate left.`, [n.key, n.left!.key]);
    }
    if (isRed(n.left) && isRed(n.left!.left)) {
      n = rotateRight(n);
      p[side] = n;
      rotations++;
      rec.snap('rotate', `Two red links in a row below ${n.right!.key}: rotate right.`, [n.key, n.right!.key]);
    }
    if (isRed(n.left) && isRed(n.right)) {
      n.red = !n.red;
      n.left!.red = false;
      n.right!.red = false;
      rec.snap('flip', `${n.key} has two red children: flip the colours, passing red up (a 4-node splits).`, [n.key]);
    }
    fix(n);
  };

  const put = (p: Holder | TreeNode, side: Side) => {
    const n = p[side];
    if (!n) {
      p[side] = newNode(key, kind === 'llrb');
      changed = true;
      rec.snap('insert', `Attach ${key} here${kind === 'llrb' ? ' with a red link' : ''}.`, [key]);
      return;
    }
    comparisons++;
    if (key === n.key) {
      rec.snap('found', `${key} is already in the tree.`, [key]);
      return;
    }
    const dir: Side = key < n.key ? 'left' : 'right';
    rec.snap('compare', `${key} ${key < n.key ? '<' : '>'} ${n.key}: go ${dir}.`, [n.key]);
    put(n, dir);
    if (!changed) return;
    if (kind === 'avl') rebalanceAvl(p, side);
    else if (kind === 'llrb') fixUpLlrb(p, side);
  };

  put(holder, 'left');
  if (kind === 'llrb' && holder.left && holder.left.red) {
    holder.left.red = false;
    rec.snap('flip', 'The root is always black.', [holder.left.key]);
  }
  rec.snap('done', changed ? `Inserted ${key}${rotations ? ` with ${rotations} rotation${rotations === 1 ? '' : 's'}` : ''}.` : `${key} was already there.`, [key]);
  return { root: holder.left, frames: rec.frames, changed, comparisons, rotations };
}

/** Delete `key` from a tree of the given kind. The input tree is not modified. */
export function remove(kind: TreeKind, root: TreeNode | null, key: number, record = true): OpOutcome {
  if (!search(root, key, false).found) {
    const frames: Frame[] = record ? [{ root, focus: [], kind: 'missing', note: `${key} is not in the tree.` }] : [];
    return { root, frames, changed: false, comparisons: search(root, key, false).path.length, rotations: 0 };
  }
  const holder: Holder = { left: cloneTree(root), right: null };
  const rec = new Recorder(holder, record);
  let comparisons = 0;
  let rotations = 0;

  if (kind === 'llrb') {
    const r = llrbDelete(holder, key, rec);
    comparisons = r.comparisons;
    rotations = r.rotations;
  } else {
    const del = (p: Holder | TreeNode, side: Side, k: number): void => {
      const n = p[side]!;
      comparisons++;
      if (k !== n.key) {
        const dir: Side = k < n.key ? 'left' : 'right';
        rec.snap('compare', `${k} ${k < n.key ? '<' : '>'} ${n.key}: go ${dir}.`, [n.key]);
        del(n, dir, k);
      } else if (!n.left || !n.right) {
        p[side] = n.left ?? n.right;
        rec.snap('delete', n.left || n.right ? `${k} has one child: lift it into ${k}'s place.` : `${k} is a leaf: remove it.`, [k]);
        return;
      } else {
        let s = n.right;
        while (s.left) s = s.left;
        rec.snap('replace', `${k} has two children: its successor ${s.key}, the smallest key on its right, takes its place.`, [k, s.key]);
        n.key = s.key;
        rec.snap('replace', `Copy ${s.key} up, then delete the old ${s.key} from the right subtree.`, [s.key]);
        del(n, 'right', s.key);
      }
      if (kind === 'avl' && p[side]) {
        const before = rotations;
        const m = p[side]!;
        fix(m);
        const bf = h(m.left) - h(m.right);
        if (bf > 1) {
          if (h(m.left!.left) < h(m.left!.right)) {
            m.left = avlRotate(m.left!, 'left');
            rotations++;
          }
          p[side] = avlRotate(m, 'right');
          rotations++;
        } else if (bf < -1) {
          if (h(m.right!.right) < h(m.right!.left)) {
            m.right = avlRotate(m.right!, 'right');
            rotations++;
          }
          p[side] = avlRotate(m, 'left');
          rotations++;
        }
        if (rotations > before) rec.snap('rotate', `${m.key} fell out of balance: rotate${rotations - before === 2 ? ' twice' : ''}.`, [p[side]!.key, m.key]);
      }
    };
    del(holder, 'left', key);
  }
  rec.snap('done', `Deleted ${key}${rotations ? ` with ${rotations} rotation${rotations === 1 ? '' : 's'}` : ''}.`, []);
  return { root: holder.left, frames: rec.frames, changed: true, comparisons, rotations };
}

/** Sedgewick's deletion for left-leaning red–black trees, recording frames. The key must be present. */
function llrbDelete(holder: Holder, key: number, rec: Recorder): { comparisons: number; rotations: number } {
  let comparisons = 0;
  let rotations = 0;
  const flip = (n: TreeNode) => {
    n.red = !n.red;
    if (n.left) n.left.red = !n.left.red;
    if (n.right) n.right.red = !n.right.red;
  };
  const rotL = (p: Holder | TreeNode, side: Side) => {
    p[side] = rotateLeft(p[side]!);
    rotations++;
    rec.snap('rotate', `Rotate left at ${p[side]!.left!.key}.`, [p[side]!.key, p[side]!.left!.key]);
  };
  const rotR = (p: Holder | TreeNode, side: Side) => {
    p[side] = rotateRight(p[side]!);
    rotations++;
    rec.snap('rotate', `Rotate right at ${p[side]!.right!.key}.`, [p[side]!.key, p[side]!.right!.key]);
  };
  const flipAt = (n: TreeNode, why: string) => {
    flip(n);
    rec.snap('flip', why, [n.key]);
  };
  const balance = (p: Holder | TreeNode, side: Side) => {
    let n = p[side]!;
    if (isRed(n.right) && !isRed(n.left)) {
      rotL(p, side);
      n = p[side]!;
    }
    if (isRed(n.left) && isRed(n.left!.left)) {
      rotR(p, side);
      n = p[side]!;
    }
    if (isRed(n.left) && isRed(n.right)) flipAt(n, `On the way back up, ${n.key} has two red children: flip them black.`);
    fix(n);
  };
  const moveRedLeft = (p: Holder | TreeNode, side: Side) => {
    flipAt(p[side]!, `Borrow: flip colours at ${p[side]!.key} so the left side has a red link to come down.`);
    if (isRed(p[side]!.right!.left)) {
      rotR(p[side]!, 'right');
      rotL(p, side);
      flipAt(p[side]!, `Give the extra red back at ${p[side]!.key}.`);
    }
  };
  const moveRedRight = (p: Holder | TreeNode, side: Side) => {
    flipAt(p[side]!, `Borrow: flip colours at ${p[side]!.key} so the right side has a red link to come down.`);
    if (isRed(p[side]!.left!.left)) {
      rotR(p, side);
      flipAt(p[side]!, `Give the extra red back at ${p[side]!.key}.`);
    }
  };
  const deleteMin = (p: Holder | TreeNode, side: Side) => {
    const n = p[side]!;
    if (!n.left) {
      p[side] = null;
      rec.snap('delete', `Remove ${n.key}, now a red leaf.`, [n.key]);
      return;
    }
    if (!isRed(n.left) && !isRed(n.left.left)) moveRedLeft(p, side);
    deleteMin(p[side]!, 'left');
    balance(p, side);
  };
  const del = (p: Holder | TreeNode, side: Side) => {
    let n = p[side]!;
    comparisons++;
    if (key < n.key) {
      rec.snap('compare', `${key} < ${n.key}: go left.`, [n.key]);
      if (!isRed(n.left) && !isRed(n.left!.left)) moveRedLeft(p, side);
      del(p[side]!, 'left');
    } else {
      if (isRed(n.left)) {
        rotR(p, side);
        n = p[side]!;
      }
      if (key === n.key && !n.right) {
        p[side] = null;
        rec.snap('delete', `Remove ${key}, now a red leaf.`, [key]);
        return;
      }
      if (!isRed(n.right) && !isRed(n.right!.left)) {
        moveRedRight(p, side);
        n = p[side]!;
      }
      if (key === n.key) {
        let s = n.right!;
        while (s.left) s = s.left;
        rec.snap('replace', `${key} has two children: its successor ${s.key} takes its place.`, [key, s.key]);
        n.key = s.key;
        deleteMin(n, 'right');
      } else {
        rec.snap('compare', `${key} > ${n.key}: go right.`, [n.key]);
        del(n, 'right');
      }
    }
    balance(p, side);
  };
  const root = holder.left!;
  if (!isRed(root.left) && !isRed(root.right)) root.red = true;
  del(holder, 'left');
  if (holder.left) holder.left.red = false;
  return { comparisons, rotations };
}

/** Build a tree by inserting keys in order, without recording. */
export function build(kind: TreeKind, keys: readonly number[]): TreeNode | null {
  let root: TreeNode | null = null;
  for (const k of keys) root = insertFast(kind, root, k);
  return root;
}

/** Insert in place, without frames or copying: for measurements on large trees. Returns the new root. */
export function insertFast(kind: TreeKind, root: TreeNode | null, key: number): TreeNode | null {
  if (kind === 'bst') {
    if (!root) return newNode(key);
    let n = root;
    for (;;) {
      if (key === n.key) return root;
      const dir: Side = key < n.key ? 'left' : 'right';
      if (!n[dir]) {
        n[dir] = newNode(key);
        return root;
      }
      n = n[dir]!;
    }
  }
  const put = (n: TreeNode | null): TreeNode => {
    if (!n) return newNode(key, kind === 'llrb');
    if (key === n.key) return n;
    if (key < n.key) n.left = put(n.left);
    else n.right = put(n.right);
    if (kind === 'avl') {
      fix(n);
      const bf = h(n.left) - h(n.right);
      if (bf > 1) {
        if (h(n.left!.left) < h(n.left!.right)) n.left = avlRotate(n.left!, 'left');
        return avlRotate(n, 'right');
      }
      if (bf < -1) {
        if (h(n.right!.right) < h(n.right!.left)) n.right = avlRotate(n.right!, 'right');
        return avlRotate(n, 'left');
      }
      return n;
    }
    if (isRed(n.right) && !isRed(n.left)) n = rotateLeft(n);
    if (isRed(n.left) && isRed(n.left!.left)) n = rotateRight(n);
    if (isRed(n.left) && isRed(n.right)) {
      n.red = !n.red;
      n.left!.red = false;
      n.right!.red = false;
    }
    fix(n);
    return n;
  };
  const r = put(root);
  if (kind === 'llrb') r.red = false;
  return r;
}

// ---------------------------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------------------------

export interface LaidOutNode {
  key: number;
  /** In-order rank: the column. */
  x: number;
  depth: number;
  red: boolean;
  balance: number;
  parent: number | null;
}

/** Place each node in the column of its in-order rank and the row of its depth. */
export function layout(root: TreeNode | null): LaidOutNode[] {
  const out: LaidOutNode[] = [];
  let x = 0;
  const walk = (n: TreeNode | null, depth: number, parent: number | null) => {
    if (!n) return;
    walk(n.left, depth + 1, n.key);
    out.push({ key: n.key, x: x++, depth, red: n.red, balance: height(n.right) - height(n.left), parent });
    walk(n.right, depth + 1, n.key);
  };
  walk(root, 0, null);
  return out;
}

export type Traversal = 'in' | 'pre' | 'post' | 'level';

/** The order in which a traversal visits the keys: in-order (left, node, right), pre-order, post-order or level by level. */
export function traverse(root: TreeNode | null, kind: Traversal): number[] {
  const out: number[] = [];
  if (kind === 'level') {
    const queue: TreeNode[] = root ? [root] : [];
    for (let i = 0; i < queue.length; i++) {
      out.push(queue[i].key);
      if (queue[i].left) queue.push(queue[i].left!);
      if (queue[i].right) queue.push(queue[i].right!);
    }
    return out;
  }
  const walk = (n: TreeNode | null) => {
    if (!n) return;
    if (kind === 'pre') out.push(n.key);
    walk(n.left);
    if (kind === 'in') out.push(n.key);
    walk(n.right);
    if (kind === 'post') out.push(n.key);
  };
  walk(root);
  return out;
}

/** Keys of n nodes in an order that builds a perfectly balanced BST: the median first, then each half's median. */
export function balancedOrder(keys: readonly number[]): number[] {
  const sorted = keys.slice().sort((a, b) => a - b);
  const out: number[] = [];
  const queue: [number, number][] = [[0, sorted.length - 1]];
  for (let i = 0; i < queue.length; i++) {
    const [lo, hi] = queue[i];
    if (lo > hi) continue;
    const mid = (lo + hi) >> 1;
    out.push(sorted[mid]);
    queue.push([lo, mid - 1], [mid + 1, hi]);
  }
  return out;
}
