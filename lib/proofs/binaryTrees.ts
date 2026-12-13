/**
 * Full binary trees and balanced bracket strings, for structural induction. A tree is a leaf or a
 * node with two subtrees; a node is addressed by its path from the root, a string of L and R.
 *
 * The recursive definitions here are the structural inductions of the lesson: leaves(t) and
 * internal(t) are defined by recursion on t, and leaves(t) = internal(t) + 1 is proved by
 * induction on t. brackets(t) is the bijection with balanced strings, "(" + left + ")" + right.
 */

export type Tree = { kind: 'leaf' } | { kind: 'node'; left: Tree; right: Tree };

export const LEAF: Tree = { kind: 'leaf' };
const node = (left: Tree, right: Tree): Tree => ({ kind: 'node', left, right });

export const MAX_INTERNAL = 24;
export const MAX_DEPTH = 7;

export function leaves(t: Tree): number {
  return t.kind === 'leaf' ? 1 : leaves(t.left) + leaves(t.right);
}

export function internal(t: Tree): number {
  return t.kind === 'leaf' ? 0 : internal(t.left) + internal(t.right) + 1;
}

function depth(t: Tree): number {
  return t.kind === 'leaf' ? 0 : 1 + Math.max(depth(t.left), depth(t.right));
}

export function brackets(t: Tree): string {
  return t.kind === 'leaf' ? '' : `(${brackets(t.left)})${brackets(t.right)}`;
}

export function subtreeAt(t: Tree, path: string): Tree | null {
  let cur: Tree = t;
  for (const step of path) {
    if (cur.kind === 'leaf' || (step !== 'L' && step !== 'R')) return null;
    cur = step === 'L' ? cur.left : cur.right;
  }
  return cur;
}

function replaceAt(t: Tree, path: string, f: (sub: Tree) => Tree): Tree {
  if (!path) return f(t);
  if (t.kind === 'leaf') return t;
  return path[0] === 'L' ? node(replaceAt(t.left, path.slice(1), f), t.right) : node(t.left, replaceAt(t.right, path.slice(1), f));
}

/** Grow the leaf at `path` into a node with two leaves, within the size caps; otherwise unchanged. */
export function grow(t: Tree, path: string): Tree {
  const sub = subtreeAt(t, path);
  if (!sub || sub.kind !== 'leaf' || internal(t) >= MAX_INTERNAL || path.length >= MAX_DEPTH) return t;
  return replaceAt(t, path, () => node(LEAF, LEAF));
}

/** Prune the node at `path` back to a leaf. */
export function prune(t: Tree, path: string): Tree {
  const sub = subtreeAt(t, path);
  if (!sub || sub.kind !== 'node') return t;
  return replaceAt(t, path, () => LEAF);
}

export type BracketParse = { ok: true; tree: Tree } | { ok: false; error: string; position: number | null };

/**
 * Read a balanced bracket string back into a tree, inverting brackets(). Spaces are ignored; ( )
 * [ ] are accepted as the two brackets. An unbalanced string is refused, saying where the running
 * count first goes wrong.
 */
export function parseBrackets(text: string): BracketParse {
  const s = text.replace(/\s/g, '').replace(/\[/g, '(').replace(/]/g, ')');
  if (/[^()]/.test(s)) return { ok: false, error: 'use only ( and )', position: null };
  if (s.length / 2 > MAX_INTERNAL) return { ok: false, error: `at most ${MAX_INTERNAL} pairs of brackets here`, position: null };
  let balance = 0;
  for (let i = 0; i < s.length; i++) {
    balance += s[i] === '(' ? 1 : -1;
    if (balance < 0) return { ok: false, error: `the “)” at position ${i + 1} closes a bracket that was never opened`, position: i };
  }
  if (balance > 0) return { ok: false, error: `${balance} bracket${balance > 1 ? 's are' : ' is'} never closed`, position: s.length };
  let pos = 0;
  // S → ε | ( S ) S
  const parse = (): Tree => {
    if (pos >= s.length || s[pos] === ')') return LEAF;
    pos++;
    const left = parse();
    pos++;
    const right = parse();
    return node(left, right);
  };
  const tree = parse();
  if (depth(tree) > MAX_DEPTH + 3) return { ok: false, error: 'that string nests too deeply to draw here', position: null };
  return { ok: true, tree };
}

export interface LaidOutNode {
  path: string;
  kind: 'leaf' | 'node';
  /** Horizontal slot (in-order position) and depth. */
  x: number;
  y: number;
  leaves: number;
  internal: number;
  /** The bracket string of this subtree. */
  brackets: string;
}

/** Positions for drawing: in-order index across, depth down. */
export function layout(t: Tree): LaidOutNode[] {
  const out: LaidOutNode[] = [];
  let slot = 0;
  const walk = (sub: Tree, path: string, d: number) => {
    if (sub.kind === 'leaf') {
      out.push({ path, kind: 'leaf', x: slot++, y: d, leaves: 1, internal: 0, brackets: '' });
      return;
    }
    walk(sub.left, path + 'L', d + 1);
    out.push({ path, kind: 'node', x: slot++, y: d, leaves: leaves(sub), internal: internal(sub), brackets: brackets(sub) });
    walk(sub.right, path + 'R', d + 1);
  };
  walk(t, '', 0);
  return out;
}
