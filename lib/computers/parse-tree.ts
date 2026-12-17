/**
 * The compiler's syntax tree (compiler.ts) as a drawable tree: a label per node, its children,
 * the statement it belongs to, and a tidy layout in which leaves sit in consecutive columns and
 * each parent is centred over its children.
 */
import type { Node } from './compiler';

export interface TreeNode {
  id: number;
  label: string;
  kind: 'statement' | 'operator' | 'leaf';
  /** Node id of the enclosing statement, for highlighting a statement's subtree. */
  stmt: number | null;
  line: number | null;
  children: TreeNode[];
}

export interface PlacedNode {
  node: TreeNode;
  /** Column (leaves are 0, 1, 2, … in order) and depth. */
  x: number;
  depth: number;
  parent: PlacedNode | null;
}

/** The tree for a whole program, under a root "program" node. Stops adding nodes beyond `maxNodes`. */
export function programTree(ast: readonly Node[], maxNodes = 120): { root: TreeNode; count: number; truncated: boolean } {
  let count = 1;
  let truncated = false;
  const make = (n: Node, stmt: number | null, line: number | null): TreeNode | null => {
    if (count >= maxNodes) {
      truncated = true;
      return null;
    }
    count++;
    const own = 'line' in n ? n.id : stmt;
    const ln = 'line' in n ? n.line : line;
    const kids = (ns: (Node | null)[]) =>
      ns
        .filter((c): c is Node => !!c)
        .map((c) => make(c, own, ln))
        .filter((c): c is TreeNode => !!c);
    switch (n.type) {
      case 'num':
        return {
          id: n.id,
          label: String(n.value),
          kind: 'leaf',
          stmt,
          line,
          children: [],
        };
      case 'var':
        return {
          id: n.id,
          label: n.name,
          kind: 'leaf',
          stmt,
          line,
          children: [],
        };
      case 'neg':
        return {
          id: n.id,
          label: '−',
          kind: 'operator',
          stmt,
          line,
          children: kids([n.arg]),
        };
      case 'bin':
        return {
          id: n.id,
          label: n.op,
          kind: 'operator',
          stmt,
          line,
          children: kids([n.left, n.right]),
        };
      case 'assign': {
        const target: TreeNode = {
          id: -1000 - n.id,
          label: n.name,
          kind: 'leaf',
          stmt: own,
          line: ln,
          children: [],
        };
        count++;
        return {
          id: n.id,
          label: '=',
          kind: 'statement',
          stmt: own,
          line: ln,
          children: [target, ...kids([n.value])],
        };
      }
      case 'print':
        return {
          id: n.id,
          label: 'print',
          kind: 'statement',
          stmt: own,
          line: ln,
          children: kids([n.value]),
        };
      case 'if': {
        const then: TreeNode = {
          id: -2000 - n.id,
          label: 'then',
          kind: 'statement',
          stmt: own,
          line: ln,
          children: kids(n.then),
        };
        const parts = [...kids([n.cond]), then];
        count++;
        if (n.otherwise) {
          parts.push({
            id: -3000 - n.id,
            label: 'else',
            kind: 'statement',
            stmt: own,
            line: ln,
            children: kids(n.otherwise),
          });
          count++;
        }
        return {
          id: n.id,
          label: 'if',
          kind: 'statement',
          stmt: own,
          line: ln,
          children: parts,
        };
      }
      case 'while': {
        const body: TreeNode = {
          id: -4000 - n.id,
          label: 'do',
          kind: 'statement',
          stmt: own,
          line: ln,
          children: kids(n.body),
        };
        count++;
        return {
          id: n.id,
          label: 'while',
          kind: 'statement',
          stmt: own,
          line: ln,
          children: [...kids([n.cond]), body],
        };
      }
      case 'block':
        return {
          id: n.id,
          label: '{ }',
          kind: 'statement',
          stmt: own,
          line: ln,
          children: kids(n.body),
        };
    }
  };
  const children = ast.map((s) => make(s, null, null)).filter((c): c is TreeNode => !!c);
  return {
    root: {
      id: -1,
      label: 'program',
      kind: 'statement',
      stmt: null,
      line: null,
      children,
    },
    count,
    truncated,
  };
}

/** Lay the tree out: leaves in consecutive columns, parents centred over their children. */
export function layoutTree(root: TreeNode): {
  nodes: PlacedNode[];
  width: number;
  depth: number;
} {
  const nodes: PlacedNode[] = [];
  let next = 0;
  let maxDepth = 0;
  const place = (n: TreeNode, depth: number, parent: PlacedNode | null): PlacedNode => {
    const p: PlacedNode = { node: n, x: 0, depth, parent };
    nodes.push(p);
    maxDepth = Math.max(maxDepth, depth);
    if (!n.children.length) p.x = next++;
    else {
      const kids = n.children.map((c) => place(c, depth + 1, p));
      p.x = (kids[0].x + kids[kids.length - 1].x) / 2;
    }
    return p;
  };
  place(root, 0, null);
  return { nodes, width: Math.max(1, next), depth: maxDepth + 1 };
}

/**
 * The value of a subtree whose leaves are all numbers, with the compiler's 32-bit integer
 * semantics (wrapping arithmetic, comparisons give 1 or 0); null if it mentions a variable or is a
 * statement. This is what constant folding computes at compile time.
 */
export function constantValue(n: TreeNode): number | null {
  if (n.kind === 'leaf') return /^\d+$/.test(n.label) ? Number(n.label) | 0 : null;
  if (n.kind !== 'operator') return null;
  const vals = n.children.map(constantValue);
  if (vals.some((v) => v === null)) return null;
  const [a, b] = vals as number[];
  if (n.children.length === 1) return n.label === '−' ? -a | 0 : null;
  switch (n.label) {
    case '+':
      return (a + b) | 0;
    case '-':
      return (a - b) | 0;
    case '*':
      return Math.imul(a, b);
    case '&':
      return a & b;
    case '|':
      return a | b;
    case '^':
      return a ^ b;
    case '<<':
      return a << (b & 31);
    case '>>':
      return a >> (b & 31);
    case '<':
      return a < b ? 1 : 0;
    case '>':
      return a > b ? 1 : 0;
    case '<=':
      return a <= b ? 1 : 0;
    case '>=':
      return a >= b ? 1 : 0;
    case '==':
      return a === b ? 1 : 0;
    case '!=':
      return a !== b ? 1 : 0;
  }
  return null;
}
