/**
 * Computational Complexity Module Configuration
 * Defines the structure and navigation for the Computational Complexity pages
 *
 * One puzzle — can these true/false switches be set so that every clause is
 * happy? — and the whole theory of hardness grows out of it: smarter search,
 * reductions, P versus NP, the Exponential Time Hypothesis, fine-grained
 * lower bounds, and the 2026 proofs that ETH is false.
 */

interface ComplexityPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const COMPLEXITY_PAGES: ComplexityPageInfo[] = [
  {
    slug: 'satisfiability',
    title: 'Satisfiability',
    shortTitle: 'SAT',
    description:
      'Flip switches until every clause is happy. Why 2ⁿ assignments is a wall, and the sharp cliff where random formulas go from easy to impossible',
    demoCount: 3,
  },
  {
    slug: 'searching-smarter',
    title: 'Searching Smarter',
    shortTitle: 'Smarter Search',
    description:
      'Backtracking with unit propagation, Schöning’s random walk, and PPSZ — every trick lowers the base of the exponential, none removes it',
    demoCount: 3,
  },
  {
    slug: 'reductions',
    title: 'Reductions',
    shortTitle: 'Reductions',
    description:
      'Turn a formula into a graph and a solution into a set of vertices. How one hard problem wears the costume of another',
    demoCount: 3,
  },
  {
    slug: 'p-versus-np',
    title: 'P versus NP',
    shortTitle: 'P vs NP',
    description:
      'Checking an answer is easy; finding one seems hard. Polynomial against exponential growth, and the map of complexity classes',
    demoCount: 3,
  },
  {
    slug: 'the-exponential-time-hypothesis',
    title: 'The Exponential Time Hypothesis',
    shortTitle: 'ETH and SETH',
    description:
      'Impagliazzo and Paturi’s 1999 bet: 3-SAT needs truly exponential time. The strong version, the sparsification lemma, and what follows',
    demoCount: 3,
  },
  {
    slug: 'fine-grained-complexity',
    title: 'Fine-Grained Complexity',
    shortTitle: 'Fine-Grained',
    description:
      'How a hypothesis about SAT says edit distance can’t beat n². Split-and-list, orthogonal vectors, and lower bounds for problems already in P',
    demoCount: 3,
  },
  {
    slug: 'a-claimed-refutation',
    title: 'The Refutation of ETH',
    shortTitle: 'ETH Refuted',
    description:
      'In October 2026 OpenAI and Anthropic each posted a Lean-checked algorithm that breaks ETH. What they prove, what Lean checks, and why SAT is not suddenly easy',
    demoCount: 3,
  },
];

export function getComplexityPageInfo(slug: string): ComplexityPageInfo | undefined {
  return COMPLEXITY_PAGES.find((p) => p.slug === slug);
}

function getComplexityPageIndex(slug: string): number {
  return COMPLEXITY_PAGES.findIndex((p) => p.slug === slug);
}

export function getPreviousComplexityPage(slug: string): ComplexityPageInfo | null {
  const index = getComplexityPageIndex(slug);
  return index > 0 ? COMPLEXITY_PAGES[index - 1] : null;
}

export function getNextComplexityPage(slug: string): ComplexityPageInfo | null {
  const index = getComplexityPageIndex(slug);
  return index >= 0 && index < COMPLEXITY_PAGES.length - 1 ? COMPLEXITY_PAGES[index + 1] : null;
}

export function getTotalComplexityDemos(): number {
  return COMPLEXITY_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
