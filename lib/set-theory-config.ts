/**
 * Set Theory Module Configuration
 * Defines the structure and navigation for the Set Theory pages
 *
 * Sets, relations and functions, with every example computed live on the reader's own sets: set
 * operations, relations and their properties, injections, surjections and bijections, composition
 * and inverses, equivalence relations and orders, counting by bijection, countable and uncountable
 * sets, Schröder–Bernstein, the axioms, ordinals and the continuum, and the axiom of choice.
 *
 * The seven original slugs are kept so bookmarks and search results still work.
 */

interface SetTheoryPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const SET_THEORY_PAGES: SetTheoryPageInfo[] = [
  {
    slug: 'sets-and-membership',
    title: 'Sets and Membership',
    shortTitle: 'Sets',
    description: 'What a set is: membership, set-builder notation, equality by members alone, and the subsets of a set',
    demoCount: 3,
  },
  {
    slug: 'set-operations',
    title: 'Set Operations',
    shortTitle: 'Operations',
    description: 'Union, intersection, difference and complement, the laws they obey, and sets as bit strings',
    demoCount: 3,
  },
  {
    slug: 'relations-and-functions',
    title: 'Relations',
    shortTitle: 'Relations',
    description: 'Cartesian products, relations as sets of pairs, reflexive, symmetric and transitive, and when a relation is a function',
    demoCount: 3,
  },
  {
    slug: 'injections-surjections-bijections',
    title: 'Injective, Surjective, Bijective',
    shortTitle: 'Injective · Surjective',
    description: 'The three properties of a function in arrow diagrams and graphs, how many of each there are, and the birthday problem',
    demoCount: 3,
  },
  {
    slug: 'composition-and-inverses',
    title: 'Composition and Inverses',
    shortTitle: 'Composition',
    description: 'Chaining functions, left and right inverses, images and inverse images, and permutations',
    demoCount: 3,
  },
  {
    slug: 'equivalence-relations',
    title: 'Equivalence Relations',
    shortTitle: 'Equivalence',
    description: 'Partitions and equivalence relations as one idea, quotients, clock arithmetic, and building the integers and rationals',
    demoCount: 3,
  },
  {
    slug: 'orders',
    title: 'Orders',
    shortTitle: 'Orders',
    description: 'Partial and total orders, Hasse diagrams, maximal versus greatest, and sorting a partial order into a line',
    demoCount: 3,
  },
  {
    slug: 'cardinality-and-counting',
    title: 'Counting by Bijection',
    shortTitle: 'Counting',
    description: 'Pigeonholes, subsets as bit strings, inclusion–exclusion and derangements, and proving two counts equal by pairing',
    demoCount: 3,
  },
  {
    slug: 'infinite-sets',
    title: 'Countable Sets',
    shortTitle: 'Countable',
    description: 'Hilbert’s Hotel, pairing ℕ × ℕ with ℕ, and listing every rational number exactly once',
    demoCount: 3,
  },
  {
    slug: 'uncountable-sets',
    title: 'Uncountable Sets',
    shortTitle: 'Uncountable',
    description: 'Cantor’s diagonal argument, Cantor’s theorem that no set maps onto its subsets, and the size of the real line',
    demoCount: 3,
  },
  {
    slug: 'schroder-bernstein',
    title: 'Schröder–Bernstein',
    shortTitle: 'Schröder–Bernstein',
    description: 'Two injections make a bijection, explicit bijections between intervals, the plane and the line, and cardinal arithmetic',
    demoCount: 3,
  },
  {
    slug: 'axiomatic-set-theory',
    title: 'Axiomatic Set Theory',
    shortTitle: 'Axioms',
    description: 'Russell’s paradox, the ZFC axioms each building something, and the numbers made from the empty set',
    demoCount: 3,
  },
  {
    slug: 'ordinals-and-the-continuum',
    title: 'Ordinals and the Continuum',
    shortTitle: 'Ordinals',
    description: 'Counting past infinity, ordinal arithmetic, Goodstein sequences, the alephs and the continuum hypothesis',
    demoCount: 3,
  },
  {
    slug: 'axiom-of-choice',
    title: 'The Axiom of Choice',
    shortTitle: 'Choice',
    description: 'Choice, well-ordering and Zorn’s lemma, the Vitali set, Banach–Tarski, and what goes wrong without choice',
    demoCount: 3,
  },
];

export function getSetTheoryPageInfo(slug: string): SetTheoryPageInfo | undefined {
  return SET_THEORY_PAGES.find((p) => p.slug === slug);
}

export function getPreviousSetTheoryPage(slug: string): SetTheoryPageInfo | undefined {
  const index = SET_THEORY_PAGES.findIndex((p) => p.slug === slug);
  return index > 0 ? SET_THEORY_PAGES[index - 1] : undefined;
}

export function getNextSetTheoryPage(slug: string): SetTheoryPageInfo | undefined {
  const index = SET_THEORY_PAGES.findIndex((p) => p.slug === slug);
  return index >= 0 && index < SET_THEORY_PAGES.length - 1 ? SET_THEORY_PAGES[index + 1] : undefined;
}

export function getTotalSetTheoryDemos(): number {
  return SET_THEORY_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
