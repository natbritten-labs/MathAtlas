/**
 * B-trees (Bayer and McCreight, 1970): search trees whose nodes hold many keys, sized to one disk
 * block, so a search reads few blocks. With minimum degree t, every node but the root holds between
 * t − 1 and 2t − 1 keys, and all leaves are at the same depth. Insertion follows Cormen et al.: on the
 * way down, split any full node before entering it, so there is always room for the key at the leaf.
 * Deletion mirrors it: before entering a node with the fewest keys allowed, give it one from a
 * sibling, or merge it with a sibling, so a key can always be spared at the leaf.
 */

export interface BNode {
  keys: number[];
  children: BNode[];
}

export interface BTree {
  t: number;
  root: BNode;
}

export interface BFrame {
  root: BNode;
  /** The node being worked on, as the path of child indices from the root. */
  path: number[];
  note: string;
  kind: 'visit' | 'split' | 'insert' | 'found' | 'missing' | 'borrow' | 'merge' | 'replace' | 'delete';
}

const leaf = (n: BNode) => n.children.length === 0;

export function createBTree(t: number): BTree {
  return { t: Math.max(2, Math.min(64, Math.floor(t))), root: { keys: [], children: [] } };
}

function cloneNode(n: BNode): BNode {
  return { keys: n.keys.slice(), children: n.children.map(cloneNode) };
}

export function bHeight(tree: BTree): number {
  let h = 1;
  for (let n = tree.root; !leaf(n); n = n.children[0]) h++;
  return h;
}

export function bKeys(n: BNode, out: number[] = []): number[] {
  if (leaf(n)) out.push(...n.keys);
  else {
    n.keys.forEach((k, i) => {
      bKeys(n.children[i], out);
      out.push(k);
    });
    bKeys(n.children[n.keys.length], out);
  }
  return out;
}

export function bNodeCount(n: BNode): number {
  return 1 + n.children.reduce((s, c) => s + bNodeCount(c), 0);
}

/** Every rule a B-tree must keep: key counts, sorted keys within the right ranges, child counts, equal leaf depth. */
export function bTreeViolations(tree: BTree): string[] {
  const out: string[] = [];
  const t = tree.t;
  let leafDepth = -1;
  const walk = (n: BNode, depth: number, lo: number, hi: number, isRoot: boolean) => {
    if (!isRoot && n.keys.length < t - 1) out.push(`a node holds ${n.keys.length} keys, fewer than t − 1 = ${t - 1}`);
    if (n.keys.length > 2 * t - 1) out.push(`a node holds ${n.keys.length} keys, more than 2t − 1 = ${2 * t - 1}`);
    for (let i = 0; i < n.keys.length; i++) {
      if (!(n.keys[i] > lo && n.keys[i] < hi)) out.push(`key ${n.keys[i]} is out of range`);
      if (i && n.keys[i] <= n.keys[i - 1]) out.push(`keys ${n.keys[i - 1]}, ${n.keys[i]} are out of order`);
    }
    if (leaf(n)) {
      if (leafDepth < 0) leafDepth = depth;
      else if (leafDepth !== depth) out.push('leaves are at different depths');
      return;
    }
    if (n.children.length !== n.keys.length + 1) out.push('a node has the wrong number of children');
    n.children.forEach((c, i) => walk(c, depth + 1, i ? n.keys[i - 1] : lo, i < n.keys.length ? n.keys[i] : hi, false));
  };
  walk(tree.root, 0, -Infinity, Infinity, true);
  return out;
}

/** Search, counting nodes read (each one a disk block) and keys compared (by binary search within a node). */
export function bSearch(tree: BTree, key: number): { found: boolean; nodesRead: number; comparisons: number; frames: BFrame[] } {
  const frames: BFrame[] = [];
  let n = tree.root;
  const path: number[] = [];
  let nodesRead = 0;
  let comparisons = 0;
  for (;;) {
    nodesRead++;
    let lo = 0;
    let hi = n.keys.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      comparisons++;
      if (n.keys[mid] < key) lo = mid + 1;
      else hi = mid;
    }
    if (lo < n.keys.length && n.keys[lo] === key) {
      comparisons++;
      frames.push({ root: tree.root, path: path.slice(), note: `Read block ${nodesRead}: ${key} is here.`, kind: 'found' });
      return { found: true, nodesRead, comparisons, frames };
    }
    if (leaf(n)) {
      frames.push({ root: tree.root, path: path.slice(), note: `Read block ${nodesRead}, a leaf: ${key} is not in the tree.`, kind: 'missing' });
      return { found: false, nodesRead, comparisons, frames };
    }
    frames.push({ root: tree.root, path: path.slice(), note: `Read block ${nodesRead}: ${key} falls in gap ${lo + 1} of ${n.keys.length + 1}, so read that child next.`, kind: 'visit' });
    path.push(lo);
    n = n.children[lo];
  }
}

/** Split the full child i of x around its median, which moves up into x. */
function splitChild(x: BNode, i: number, t: number): number {
  const y = x.children[i];
  const median = y.keys[t - 1];
  const z: BNode = { keys: y.keys.slice(t), children: leaf(y) ? [] : y.children.slice(t) };
  y.keys = y.keys.slice(0, t - 1);
  if (!leaf(y)) y.children = y.children.slice(0, t);
  x.keys.splice(i, 0, median);
  x.children.splice(i + 1, 0, z);
  return median;
}

/** Insert a key, returning the new tree and frames of each split. The input tree is not modified. */
export function bInsert(tree: BTree, key: number, record = true): { tree: BTree; frames: BFrame[]; splits: number; inserted: boolean } {
  const frames: BFrame[] = [];
  if (bSearch(tree, key).found) {
    if (record) frames.push({ root: tree.root, path: [], note: `${key} is already in the tree.`, kind: 'found' });
    return { tree, frames, splits: 0, inserted: false };
  }
  const t = tree.t;
  const out: BTree = { t, root: record ? cloneNode(tree.root) : tree.root };
  const snap = (path: number[], note: string, kind: BFrame['kind']) => {
    if (record && frames.length < 400) frames.push({ root: cloneNode(out.root), path: path.slice(), note, kind });
  };
  let splits = 0;
  if (out.root.keys.length === 2 * t - 1) {
    const old = out.root;
    out.root = { keys: [], children: [old] };
    const m = splitChild(out.root, 0, t);
    splits++;
    snap([], `The root is full: split it around ${m}, which becomes a new root. This is the only way a B-tree grows taller.`, 'split');
  }
  let n = out.root;
  const path: number[] = [];
  while (!leaf(n)) {
    let i = 0;
    while (i < n.keys.length && key > n.keys[i]) i++;
    if (n.children[i].keys.length === 2 * t - 1) {
      const m = splitChild(n, i, t);
      splits++;
      snap(path, `The child to enter is full: split it, moving its median ${m} up.`, 'split');
      if (key > n.keys[i]) i++;
    }
    path.push(i);
    n = n.children[i];
  }
  let i = 0;
  while (i < n.keys.length && key > n.keys[i]) i++;
  n.keys.splice(i, 0, key);
  snap(path, `Put ${key} into the leaf, which has room.`, 'insert');
  return { tree: out, frames, splits, inserted: true };
}

/** Delete a key, returning the new tree and frames of each repair. With record off, the tree is changed in place. */
export function bDelete(tree: BTree, key: number, record = true): { tree: BTree; frames: BFrame[]; merges: number; borrows: number; deleted: boolean } {
  const frames: BFrame[] = [];
  if (!bSearch(tree, key).found) {
    if (record) frames.push({ root: tree.root, path: [], note: `${key} is not in the tree.`, kind: 'missing' });
    return { tree, frames, merges: 0, borrows: 0, deleted: false };
  }
  const t = tree.t;
  const out: BTree = { t, root: record ? cloneNode(tree.root) : tree.root };
  const snap = (path: number[], note: string, kind: BFrame['kind']) => {
    if (record && frames.length < 400) frames.push({ root: cloneNode(out.root), path: path.slice(), note, kind });
  };
  let merges = 0;
  let borrows = 0;
  let n = out.root;
  let k = key;
  let path: number[] = [];
  /** Join children i and i + 1 of n around the key between them, and step into the result. */
  const mergeInto = (i: number) => {
    const y = n.children[i];
    const z = n.children[i + 1];
    const sep = n.keys[i];
    y.keys.push(sep, ...z.keys);
    y.children.push(...z.children);
    n.keys.splice(i, 1);
    n.children.splice(i + 1, 1);
    merges++;
    const emptied = n === out.root && n.keys.length === 0;
    if (emptied) out.root = y;
    path = emptied ? [] : [...path, i];
    snap(path, `Two siblings hold only ${t - 1} key${t === 2 ? '' : 's'} each: merge them around ${sep} from the parent.${emptied ? ' That emptied the root, so the tree loses a level.' : ''}`, 'merge');
    n = y;
  };
  for (;;) {
    let i = 0;
    while (i < n.keys.length && k > n.keys[i]) i++;
    const here = i < n.keys.length && n.keys[i] === k;
    if (leaf(n)) {
      n.keys.splice(i, 1);
      snap(path, `Remove ${k} from the leaf, which can spare it.`, 'delete');
      return { tree: out, frames, merges, borrows, deleted: true };
    }
    if (here) {
      // Replace an inner key by its neighbour in sorted order, from whichever child can spare one.
      const before = n.children[i].keys.length >= t;
      if (before || n.children[i + 1].keys.length >= t) {
        let m = n.children[before ? i : i + 1];
        while (!leaf(m)) m = m.children[before ? m.children.length - 1 : 0];
        const swap = m.keys[before ? m.keys.length - 1 : 0];
        n.keys[i] = swap;
        snap(path, `${k} is not in a leaf: ${swap}, the next key ${before ? 'below' : 'above'} it, takes its place. Now delete the old ${swap}.`, 'replace');
        k = swap;
        path = [...path, before ? i : i + 1];
        n = n.children[before ? i : i + 1];
      } else mergeInto(i);
      continue;
    }
    const c = n.children[i];
    if (c.keys.length >= t) {
      path = [...path, i];
      n = c;
      continue;
    }
    const left = i > 0 ? n.children[i - 1] : null;
    const right = i < n.keys.length ? n.children[i + 1] : null;
    if (left && left.keys.length >= t) {
      c.keys.unshift(n.keys[i - 1]);
      n.keys[i - 1] = left.keys.pop()!;
      if (!leaf(left)) c.children.unshift(left.children.pop()!);
    } else if (right && right.keys.length >= t) {
      c.keys.push(n.keys[i]);
      n.keys[i] = right.keys.shift()!;
      if (!leaf(right)) c.children.push(right.children.shift()!);
    } else {
      mergeInto(right ? i : i - 1);
      continue;
    }
    borrows++;
    path = [...path, i];
    snap(path, `The child to enter has no key to spare, so it borrows one: a key comes down from the parent, and a sibling’s moves up to replace it.`, 'borrow');
    n = c;
  }
}

/** Build a B-tree of minimum degree t from keys, without recording. */
export function buildBTree(t: number, keys: readonly number[]): BTree {
  let tree = createBTree(t);
  for (const k of keys) tree = bInsert(tree, k, false).tree;
  return tree;
}

/** The fewest and most levels a B-tree of minimum degree t holding n keys can have. */
export function bHeightBounds(n: number, t: number): { min: number; max: number } {
  if (n < 1) return { min: 1, max: 1 };
  // Whole-number arithmetic: logarithms round exact powers the wrong way. A tree of h levels holds
  // at most (2t)ʰ − 1 keys and at least 2tʰ⁻¹ − 1.
  let min = 1;
  for (let full = 2 * t; full - 1 < n; full *= 2 * t) min++;
  let max = 1;
  for (let thin = 2 * t; thin - 1 <= n; thin *= t) max++;
  return { min, max };
}
