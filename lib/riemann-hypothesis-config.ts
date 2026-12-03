/**
 * Riemann Hypothesis Module Configuration
 * Defines the structure and navigation for the Riemann Hypothesis pages
 *
 * One hypothesis, proved in November 2026, followed from the question it
 * answers (how are the primes distributed?) to the evidence, the equivalent
 * forms, the places where it was a theorem first, and the proof. Every zero the reader sees is
 * one their browser found. Where the Number Theory module introduces the zeta
 * function in one lesson, this module computes with it throughout.
 */

interface RiemannPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const RIEMANN_PAGES: RiemannPageInfo[] = [
  {
    slug: 'the-prime-staircase',
    title: 'The Prime Staircase',
    shortTitle: 'Counting Primes',
    description:
      'Primes look random one at a time and lawful in bulk. Count them, weigh them the way Chebyshev did, and measure how far the best smooth guess is from the truth: the gap the Riemann hypothesis, proved in 2026, is about',
    demoCount: 3,
  },
  {
    slug: 'eulers-product',
    title: 'Euler’s Golden Key',
    shortTitle: 'Euler’s Product',
    description:
      'A sum over all whole numbers equals a product over all primes. Build both sides, watch them agree, and see how one identity turns questions about primes into questions about a function',
    demoCount: 3,
  },
  {
    slug: 'beyond-the-edge',
    title: 'Continuing Past the Edge',
    shortTitle: 'Continuation',
    description:
      'The series for zeta stops making sense at 1, but the function does not. Extend it across the whole plane three different ways and find out what 1 + 2 + 3 + … = −1/12 really means',
    demoCount: 3,
  },
  {
    slug: 'the-mirror',
    title: 'The Mirror at One Half',
    shortTitle: 'Functional Equation',
    description:
      'Zeta at s and at 1 − s are tied together by a symmetry that comes from the Fourier transform. Complete the function, fold the plane along the critical line and see why it is the natural home of the zeros, which the symmetry alone does not prove',
    demoCount: 3,
  },
  {
    slug: 'the-critical-line',
    title: 'Hunting Zeros on the Critical Line',
    shortTitle: 'The Critical Line',
    description:
      'On the line of symmetry zeta becomes a real function you can plot, and every sign change is a zero. Find the first ones yourself, then compute thousands the way Riemann secretly did',
    demoCount: 3,
  },
  {
    slug: 'primes-from-zeros',
    title: 'Primes from Zeros',
    shortTitle: 'Explicit Formula',
    description:
      'Each zero is a wave, and added together the waves build the staircase of primes exactly. Switch them on one at a time and hear what the primes are made of',
    demoCount: 3,
  },
  {
    slug: 'what-the-hypothesis-says',
    title: 'What the Hypothesis Says',
    shortTitle: 'The Hypothesis',
    description:
      'The real part of a zero sets how loud its wave is. Move a zero off the line and watch the primes go wrong, then read the hypothesis as a precise promise about the error in counting primes, a promise that became a theorem in November 2026',
    demoCount: 3,
  },
  {
    slug: 'counting-zeros',
    title: 'Proving There Are No Others',
    shortTitle: 'Counting Zeros',
    description:
      'Finding zeros on the line is not enough: you must show none were missed off it. Count zeros by winding number, apply Turing’s method and check every zero up to a height of your choosing, as was done before the proof',
    demoCount: 3,
  },
  {
    slug: 'disguises',
    title: 'The Hypothesis in Disguise',
    shortTitle: 'Equivalent Forms',
    description:
      'The same statement can be made about coin-flip sums of the Möbius function, about how evenly fractions are spaced, and about the divisors of a single whole number. Test each form and see why they are one, and so all true together since 2026',
    demoCount: 3,
  },
  {
    slug: 'evidence-and-its-limits',
    title: 'When Evidence Misleads',
    shortTitle: 'Evidence',
    description:
      'Trillions of computed zeros lay on the line, and number theory is full of patterns that held just as long before failing. Meet Skewes’ number, the Mertens conjecture and a pair of zeros that almost was not there, and see why the evidence was never the proof',
    demoCount: 3,
  },
  {
    slug: 'a-spectrum-without-an-operator',
    title: 'A Spectrum Without an Operator',
    shortTitle: 'The Spectrum',
    description:
      'The zeros repel one another exactly as the energy levels of a chaotic quantum system do. Measure their statistics, predict the size of zeta from random matrices and heat the zeros until they fall onto the line',
    demoCount: 3,
  },
  {
    slug: 'the-family',
    title: 'A Family of Zeta Functions',
    shortTitle: 'L-Functions',
    description:
      'Zeta has relatives, each with its own zeros and its own hypothesis, which the certified proof for zeta does not cover. Race primes against one another, find the zeros that referee the race, and meet an impostor whose zeros wander off the line',
    demoCount: 3,
  },
  {
    slug: 'where-it-is-true',
    title: 'Where the Hypothesis Is a Theorem',
    shortTitle: 'Finite Fields',
    description:
      'Replace whole numbers by polynomials over a finite field and the Riemann hypothesis was proved decades before 2026. Count points on curves, compute their zeta functions and watch every zero land on its circle',
    demoCount: 3,
  },
  {
    slug: 'the-state-of-play',
    title: 'What Is Actually Known',
    shortTitle: 'State of Play',
    description:
      'The hypothesis was proved in November 2026 by a machine-checked proof. Map what human methods had reached before it, from the zero-free region to the fraction of zeros on the line, follow the lines of attack and the claims that did not survive, and see what remains to be done',
    demoCount: 3,
  },
];

export function getRiemannPageInfo(slug: string): RiemannPageInfo | undefined {
  return RIEMANN_PAGES.find((page) => page.slug === slug);
}

export function getNextRiemannPage(currentSlug: string): RiemannPageInfo | undefined {
  const currentIndex = RIEMANN_PAGES.findIndex((page) => page.slug === currentSlug);
  if (currentIndex === -1 || currentIndex === RIEMANN_PAGES.length - 1) return undefined;
  return RIEMANN_PAGES[currentIndex + 1];
}

export function getPreviousRiemannPage(currentSlug: string): RiemannPageInfo | undefined {
  const currentIndex = RIEMANN_PAGES.findIndex((page) => page.slug === currentSlug);
  if (currentIndex <= 0) return undefined;
  return RIEMANN_PAGES[currentIndex - 1];
}

export function getTotalRiemannDemos(): number {
  return RIEMANN_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
