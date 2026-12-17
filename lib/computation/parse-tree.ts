/**
 * Drawing and reading parse trees: a tidy layout (leaves evenly spaced in reading order, each
 * parent centred over its children) and the value of an arithmetic expression tree, so that two
 * parse trees of one ambiguous expression can be seen to mean different numbers.
 */

import type { ParseTree } from './grammar';

interface PlacedNode {
  symbol: string;
  /** Horizontal position in leaf units (0 … leaves − 1). */
  x: number;
  depth: number;
  /** Index of the parent in the node list, −1 for the root. */
  parent: number;
  leaf: boolean;
}

export interface TreeLayout {
  nodes: PlacedNode[];
  leaves: number;
  depth: number;
}

/** Lay out a tree: leaves (terminals and empty nonterminals) at 0, 1, 2, …, parents centred. */
export function layoutTree(tree: ParseTree): TreeLayout {
  const nodes: PlacedNode[] = [];
  let leaves = 0;
  let depth = 0;
  const place = (t: ParseTree, d: number, parent: number): number => {
    const index = nodes.length;
    nodes.push({ symbol: t.symbol, x: 0, depth: d, parent, leaf: t.children.length === 0 });
    depth = Math.max(depth, d);
    if (t.children.length === 0) {
      nodes[index].x = leaves++;
    } else {
      const xs = t.children.map((c) => nodes[place(c, d + 1, index)].x);
      nodes[index].x = (Math.min(...xs) + Math.max(...xs)) / 2;
    }
    return index;
  };
  place(tree, 0, -1);
  return { nodes, leaves, depth };
}

/**
 * The value of an expression tree whose terminals are digits, + , * , - and brackets, reading
 * each node by its children: a digit, (E), or L op R. Returns null if the tree is not of that
 * shape (for example in a grammar about something else).
 */
export function evaluateTree(tree: ParseTree): number | null {
  const kids = tree.children;
  if (kids.length === 0) return /^[0-9]$/.test(tree.symbol) ? Number(tree.symbol) : null;
  if (kids.length === 1) return evaluateTree(kids[0]);
  if (kids.length === 3) {
    if (kids[0].symbol === '(' && kids[2].symbol === ')') return evaluateTree(kids[1]);
    const op = kids[1].children.length === 0 ? kids[1].symbol : null;
    const l = evaluateTree(kids[0]);
    const r = evaluateTree(kids[2]);
    if (l === null || r === null) return null;
    if (op === '+') return l + r;
    if (op === '*') return l * r;
    if (op === '-') return l - r;
  }
  return null;
}
