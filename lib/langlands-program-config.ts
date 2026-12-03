/**
 * Langlands Program Module Configuration
 * Defines the structure and navigation for the Langlands Program pages
 *
 * One question — how many solutions does an equation have modulo each prime? —
 * followed from quadratic reciprocity to the frontier. On one side sit
 * equations and their symmetries (Galois groups, point counts); on the other,
 * highly symmetric functions (modular and automorphic forms). The Langlands
 * program says the two sides carry the same numbers, and every lesson here
 * computes both sides in the browser and watches them agree.
 */

interface LanglandsPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const LANGLANDS_PAGES: LanglandsPageInfo[] = [
  {
    slug: 'reciprocity',
    title: 'Reciprocity Laws',
    shortTitle: 'Reciprocity',
    description:
      'Count the solutions of an equation modulo each prime and a pattern appears. For x² + 1 it depends only on p mod 4 — the first reciprocity law — and Frobenius turns every prime into a permutation of the roots',
    demoCount: 3,
  },
  {
    slug: 'a-law-without-a-modulus',
    title: 'A Law Without a Modulus',
    shortTitle: 'Beyond Moduli',
    description:
      'For x³ − x − 1 no modulus predicts the pattern. An infinite product does: multiply out q∏(1 − qⁿ)(1 − q²³ⁿ) and its coefficients count the roots at every prime',
    demoCount: 3,
  },
  {
    slug: 'modular-forms',
    title: 'Modular Forms',
    shortTitle: 'Modular Forms',
    description:
      'Functions on the upper half-plane with more symmetry than seems possible. The modular group, its fundamental domain, q-expansions, and why having too few forms forces identities between numbers',
    demoCount: 3,
  },
  {
    slug: 'hecke-operators',
    title: 'Hecke Operators',
    shortTitle: 'Hecke Operators',
    description:
      'Ramanujan noticed that τ(mn) = τ(m)τ(n). Hecke explained it with operators that average over sublattices, and Deligne proved the bound that Ramanujan guessed',
    demoCount: 3,
  },
  {
    slug: 'curves-over-finite-fields',
    title: 'Counting Points on Curves',
    shortTitle: 'Points mod p',
    description:
      'An elliptic curve modulo p is a finite scatter of points that still add like a group. Count them, and the error a_p = p + 1 − N never strays past 2√p',
    demoCount: 3,
  },
  {
    slug: 'modularity',
    title: 'The Modularity Theorem',
    shortTitle: 'Modularity',
    description:
      'Two machines, one output: point counts of y² + y = x³ − x² and the coefficients of η(z)²η(11z)². The theorem behind Fermat’s Last Theorem, checked prime by prime',
    demoCount: 3,
  },
  {
    slug: 'l-functions',
    title: 'L-functions',
    shortTitle: 'L-functions',
    description:
      'Pack one number per prime into an Euler product and a function appears, with a mirror symmetry and zeros on a line. Where it vanishes at the centre is the subject of a million-dollar conjecture',
    demoCount: 3,
  },
  {
    slug: 'sato-tate',
    title: 'The Sato–Tate Law',
    shortTitle: 'Sato–Tate',
    description:
      'The numbers a_p look random, and their randomness has a shape: a semicircle. The proof ran through symmetric powers — the first real test of functoriality',
    demoCount: 3,
  },
  {
    slug: 'galois-representations',
    title: 'Galois Representations',
    shortTitle: 'Galois Reps',
    description:
      'The symmetries of all algebraic numbers are too big to see whole, so let them act on something small. Torsion points turn each prime into a 2 × 2 matrix whose trace is a_p',
    demoCount: 3,
  },
  {
    slug: 'every-prime-at-once',
    title: 'Every Prime at Once',
    shortTitle: 'Local and Global',
    description:
      'Each prime gives its own way to measure a number, and the real line is one more. The adeles hold them all together, and an automorphic representation is one matrix for every prime',
    demoCount: 3,
  },
  {
    slug: 'the-dual-group',
    title: 'The Dual Group and Functoriality',
    shortTitle: 'Functoriality',
    description:
      'Swap long roots for short and each group gets a dual. Langlands’s central conjecture: a map between dual groups carries automorphic forms from one group to another',
    demoCount: 3,
  },
  {
    slug: 'the-rosetta-stone',
    title: 'The Rosetta Stone',
    shortTitle: 'Rosetta Stone',
    description:
      'André Weil’s three columns: numbers, polynomials over finite fields, and Riemann surfaces. In the middle column the Riemann hypothesis is a theorem, and in the third Langlands became geometry',
    demoCount: 3,
  },
  {
    slug: 'the-frontier',
    title: 'The Frontier',
    shortTitle: 'The Frontier',
    description:
      'What is proved, what is not, and what was settled recently: the fundamental lemma, the geometric Langlands conjecture, and modularity for genus 2. A map of the program as it stands',
    demoCount: 3,
  },
];

export function getLanglandsPageInfo(slug: string): LanglandsPageInfo | undefined {
  return LANGLANDS_PAGES.find((p) => p.slug === slug);
}

function getLanglandsPageIndex(slug: string): number {
  return LANGLANDS_PAGES.findIndex((p) => p.slug === slug);
}

export function getPreviousLanglandsPage(slug: string): LanglandsPageInfo | null {
  const index = getLanglandsPageIndex(slug);
  return index > 0 ? LANGLANDS_PAGES[index - 1] : null;
}

export function getNextLanglandsPage(slug: string): LanglandsPageInfo | null {
  const index = getLanglandsPageIndex(slug);
  return index >= 0 && index < LANGLANDS_PAGES.length - 1 ? LANGLANDS_PAGES[index + 1] : null;
}

export function getTotalLanglandsDemos(): number {
  return LANGLANDS_PAGES.reduce((sum, p) => sum + p.demoCount, 0);
}
