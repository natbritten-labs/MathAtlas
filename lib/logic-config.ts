interface LogicPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const LOGIC_PAGES: LogicPageInfo[] = [
  {
    slug: 'propositional-logic',
    title: 'Propositional Logic',
    shortTitle: 'Propositional',
    description: 'Truth tables, connectives, tautologies, and equivalence',
    demoCount: 3,
  },
  {
    slug: 'normal-forms',
    title: 'Boolean Algebra & Normal Forms',
    shortTitle: 'Normal Forms',
    description: 'CNF, DNF, logic gates, and Karnaugh maps',
    demoCount: 3,
  },
  {
    slug: 'predicate-logic',
    title: 'Predicate Logic',
    shortTitle: 'Predicates',
    description: 'Quantifiers, variable binding, and prenex normal form',
    demoCount: 3,
  },
  {
    slug: 'natural-deduction',
    title: 'Natural Deduction',
    shortTitle: 'Deduction',
    description: 'Proof rules, proof trees, and classic derivations',
    demoCount: 3,
  },
  {
    slug: 'tableaux',
    title: 'Semantic Tableaux',
    shortTitle: 'Tableaux',
    description: 'Truth trees, countermodels, and argument validation',
    demoCount: 3,
  },
  {
    slug: 'soundness-completeness',
    title: 'Soundness & Completeness',
    shortTitle: 'Completeness',
    description: 'Syntax meets semantics — the fundamental bridge',
    demoCount: 3,
  },
  {
    slug: 'incompleteness',
    title: 'Godel & Incompleteness',
    shortTitle: 'Incompleteness',
    description: 'Godel numbering, self-reference, and the limits of proof',
    demoCount: 3,
  },
  {
    slug: 'logic-in-practice',
    title: 'Logic in Practice',
    shortTitle: 'Practice',
    description: 'SAT solving, logic circuits, and Sudoku as logic',
    demoCount: 3,
  },
];

export function getLogicPageInfo(slug: string): LogicPageInfo | undefined {
  return LOGIC_PAGES.find((page) => page.slug === slug);
}

export function getPreviousLogicPage(slug: string): LogicPageInfo | undefined {
  const index = LOGIC_PAGES.findIndex((page) => page.slug === slug);
  if (index > 0) {
    return LOGIC_PAGES[index - 1];
  }
  return undefined;
}

export function getNextLogicPage(slug: string): LogicPageInfo | undefined {
  const index = LOGIC_PAGES.findIndex((page) => page.slug === slug);
  if (index >= 0 && index < LOGIC_PAGES.length - 1) {
    return LOGIC_PAGES[index + 1];
  }
  return undefined;
}

export function getTotalLogicDemos(): number {
  return LOGIC_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
