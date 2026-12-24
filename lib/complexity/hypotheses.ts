/**
 * The fine-grained landscape: three source hypotheses and some of the problems
 * whose conditional lower bounds rest on them. Edges point from what is
 * assumed to what it holds down. Positions are hand-placed in a 1000 × 520
 * view box.
 */

export type HypothesisId = 'seth' | 'threesum' | 'apsp';

export interface WebNode {
  id: string;
  kind: 'hypothesis' | 'problem';
  /** Label lines for the diagram. */
  lines: string[];
  /** Full name for the card. */
  name: string;
  /** What the problem is, or what the hypothesis says. */
  statement: string;
  /** Best known algorithm (problems) or best known algorithm for the underlying problem (hypotheses). */
  best: string;
  /** Conditional lower bound (problems) or the conjectured bound (hypotheses). */
  lower: string;
  reference: string;
  x: number;
  y: number;
}

export const WEB_VIEWBOX = { width: 1000, height: 520 };

export const WEB_NODES: WebNode[] = [
  {
    id: 'seth',
    kind: 'hypothesis',
    lines: ['SETH'],
    name: 'Strong Exponential Time Hypothesis',
    statement:
      'For every ε > 0 there is a k such that k-SAT on n variables cannot be solved in time O(2^{(1−ε)n}). The savings of the older k-SAT algorithms shrink to nothing as k grows, which made it plausible.',
    best: '2^{o(n)} for every fixed k, by Lean proofs of October 2026, re-checked independently, not yet refereed; before that, about 2^{(1−c/k)n} (PPSZ and relatives)',
    lower: 'no 2^{(1−ε)n} algorithm works for all k; the October 2026 proofs, if they stand, refute this',
    reference: 'Impagliazzo & Paturi (1999); Impagliazzo, Paturi & Zane (sparsification)',
    x: 250,
    y: 60,
  },
  {
    id: 'ov',
    kind: 'problem',
    lines: ['Orthogonal', 'Vectors'],
    name: 'Orthogonal Vectors (OV)',
    statement:
      'Given N vectors in {0,1}^d on each side, is there a pair with inner product 0? The trivial algorithm checks all N² pairs.',
    best: 'N^{2 − 1/O(log c)} for d = c log N (Abboud, Williams & Yu 2015)',
    lower: 'no N^{2−ε}·poly(d) for d = ω(log N), unless SETH fails',
    reference: 'Williams (2005), split and list',
    x: 250,
    y: 185,
  },
  {
    id: 'edit',
    kind: 'problem',
    lines: ['Edit', 'distance'],
    name: 'Edit distance',
    statement:
      'The fewest insertions, deletions and substitutions turning one string of length n into another.',
    best: 'O(n²/log² n) (Masek & Paterson 1980)',
    lower: 'no O(n^{2−ε}), unless SETH fails',
    reference: 'Backurs & Indyk (STOC 2015; SIAM J. Comput. 2018)',
    x: 70,
    y: 340,
  },
  {
    id: 'lcs',
    kind: 'problem',
    lines: ['Longest common', 'subsequence'],
    name: 'Longest common subsequence (LCS)',
    statement: 'The longest sequence of letters appearing in order (not necessarily contiguously) in both strings.',
    best: 'n² up to log factors (dynamic programming with Four Russians speed-ups)',
    lower: 'no O(n^{2−ε}), unless SETH fails',
    reference: 'Abboud, Backurs & Vassilevska Williams (2015); Bringmann & Künnemann (2015)',
    x: 190,
    y: 430,
  },
  {
    id: 'frechet',
    kind: 'problem',
    lines: ['Fréchet', 'distance'],
    name: 'Fréchet distance',
    statement:
      'The “dog-leash” distance between two polygonal curves of n vertices: the shortest leash letting a person and a dog walk their curves forwards from start to end.',
    best: 'O(n² log n) (Alt & Godau 1995), with small log-factor improvements since',
    lower: 'no O(n^{2−ε}), unless SETH fails',
    reference: 'Bringmann (2014)',
    x: 320,
    y: 340,
  },
  {
    id: 'diameter',
    kind: 'problem',
    lines: ['Diameter', '(< 3/2 approx.)'],
    name: 'Approximating the diameter of a sparse graph',
    statement:
      'The diameter is the largest distance between two vertices. Exactly: breadth-first search from every vertex, O(mn) time. A 3/2-approximation runs in Õ(m√n) time.',
    best: 'exact O(mn); 3/2-approximation in Õ(m√n) (Roditty & Vassilevska Williams 2013)',
    lower: 'no better-than-3/2 approximation in O(m^{2−ε}) on sparse graphs, unless SETH fails',
    reference: 'Roditty & Vassilevska Williams (2013)',
    x: 445,
    y: 430,
  },
  {
    id: 'threesum',
    kind: 'hypothesis',
    lines: ['3SUM'],
    name: '3SUM hypothesis',
    statement:
      'Given n integers, deciding whether three of them sum to 0 requires n^{2−o(1)} time: no O(n^{2−ε}) algorithm for any ε > 0.',
    best: 'about n² / (log n / log log n)^{2/3} (Grønlund & Pettie 2014); a 2026 preprint with a Lean formalisation, not yet peer reviewed, claims about n^{1.9992} (Alman & Vassilevska Williams)',
    lower: 'conjectured: no n^{2−ε} algorithm; the 2026 preprint, if right, refutes this',
    reference: 'Gajentaan & Overmars (1995), who introduced 3SUM-hardness',
    x: 610,
    y: 60,
  },
  {
    id: 'collinear',
    kind: 'problem',
    lines: ['Three collinear', 'points'],
    name: 'Three collinear points',
    statement: 'Given n points in the plane, do some three of them lie on a common line?',
    best: 'O(n²)',
    lower: 'no O(n^{2−ε}), unless the 3SUM hypothesis fails',
    reference: 'Gajentaan & Overmars (1995)',
    x: 610,
    y: 230,
  },
  {
    id: 'apsp',
    kind: 'hypothesis',
    lines: ['APSP'],
    name: 'APSP hypothesis',
    statement:
      'All-pairs shortest paths in an n-vertex graph with integer edge weights needs n^{3−o(1)} time: no O(n^{3−ε}) algorithm for any ε > 0.',
    best: 'n³ / 2^{Ω(√log n)} (Williams 2014): faster than n³/logᶜ n for every c, yet not n^{3−ε}; a 2026 preprint with a Lean formalisation, not yet peer reviewed, claims about n^{2.9995} (Alman & Vassilevska Williams)',
    lower: 'conjectured: no n^{3−ε} algorithm; the 2026 preprint, if right, refutes this',
    reference: 'Floyd–Warshall O(n³) is the textbook algorithm',
    x: 860,
    y: 60,
  },
  {
    id: 'minplus',
    kind: 'problem',
    lines: ['Min-plus', 'product'],
    name: 'Min-plus matrix product',
    statement: 'Multiply two n × n matrices with (min, +) in place of (+, ×). Equivalent to APSP under subcubic reductions.',
    best: 'n³ / 2^{Ω(√log n)}, as for APSP',
    lower: 'no O(n^{3−ε}), unless the APSP hypothesis fails',
    reference: 'Vassilevska Williams & Williams (2010)',
    x: 760,
    y: 210,
  },
  {
    id: 'negtri',
    kind: 'problem',
    lines: ['Negative', 'triangle'],
    name: 'Negative triangle',
    statement: 'Does an edge-weighted graph contain a triangle whose three weights sum to less than zero?',
    best: 'n³ / 2^{Ω(√log n)}, as for APSP',
    lower: 'no O(n^{3−ε}), unless the APSP hypothesis fails',
    reference: 'Vassilevska Williams & Williams (2010)',
    x: 930,
    y: 210,
  },
  {
    id: 'replacement',
    kind: 'problem',
    lines: ['Replacement', 'paths'],
    name: 'Replacement paths',
    statement:
      'For each edge on a shortest s–t path, the length of the shortest s–t path avoiding that edge.',
    best: 'n³ / 2^{Ω(√log n)}, as for APSP',
    lower: 'no O(n^{3−ε}), unless the APSP hypothesis fails',
    reference: 'Vassilevska Williams & Williams (2010)',
    x: 760,
    y: 360,
  },
  {
    id: 'radius',
    kind: 'problem',
    lines: ['Graph', 'radius'],
    name: 'Graph radius',
    statement:
      'The smallest, over all vertices v, of the largest distance from v: the eccentricity of the most central vertex.',
    best: 'n³ / 2^{Ω(√log n)}, via APSP',
    lower: 'no O(n^{3−ε}), unless the APSP hypothesis fails',
    reference: 'Abboud, Grandoni & Vassilevska Williams (2015)',
    x: 930,
    y: 360,
  },
];

/** [from, to]: a fast algorithm for `to` would give a fast algorithm for (or refute) `from`. */
export const WEB_EDGES: [string, string][] = [
  ['seth', 'ov'],
  ['ov', 'edit'],
  ['ov', 'lcs'],
  ['ov', 'frechet'],
  ['ov', 'diameter'],
  ['threesum', 'collinear'],
  ['apsp', 'minplus'],
  ['apsp', 'negtri'],
  ['apsp', 'replacement'],
  ['apsp', 'radius'],
];

/** Edges that are subcubic equivalences (both directions hold). */
export const EQUIVALENCE_EDGES = new Set(['apsp-minplus', 'apsp-negtri', 'apsp-replacement', 'apsp-radius']);

export const HYPOTHESES: HypothesisId[] = ['seth', 'threesum', 'apsp'];

export function nodeById(id: string): WebNode | undefined {
  return WEB_NODES.find((n) => n.id === id);
}

/** Every node reachable from `id` along edges (excluding `id` itself). */
export function descendants(id: string): Set<string> {
  const out = new Set<string>();
  const stack = [id];
  while (stack.length) {
    const cur = stack.pop()!;
    for (const [a, b] of WEB_EDGES) {
      if (a === cur && !out.has(b)) {
        out.add(b);
        stack.push(b);
      }
    }
  }
  return out;
}

/** The source hypotheses a node's lower bound rests on. */
export function rootsOf(id: string): HypothesisId[] {
  return HYPOTHESES.filter((h) => h === id || descendants(h).has(id));
}

/**
 * Nodes whose lower bound is lost when the hypotheses in `assumedFalse` fail.
 * `keepOV` models the OV hypothesis surviving a failure of SETH: OV and its
 * dependents keep their bounds, now resting on OVH alone.
 */
export function lostBounds(assumedFalse: Set<HypothesisId>, keepOV = false): Set<string> {
  const lost = new Set<string>();
  for (const h of assumedFalse) {
    for (const d of descendants(h)) {
      if (keepOV && h === 'seth' && (d === 'ov' || descendants('ov').has(d))) continue;
      lost.add(d);
    }
  }
  return lost;
}
