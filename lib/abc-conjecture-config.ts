/**
 * abc Conjecture Module Configuration
 *
 * a + b = c, with a, b, c coprime: adding is easy, and the prime factors of the three numbers
 * should have nothing to do with each other. The abc conjecture (Oesterlé and Masser, 1985) makes
 * that precise with the radical rad(abc), the product of the distinct primes dividing abc. The
 * module computes everything live: radicals and qualities, every hit up to a million, the record
 * triples (recomputed), the polynomial theorem that is proved, Fermat, perfect powers, the Frey
 * curve and Szpiro's conjecture, Wieferich primes, the unconditional bounds, the search, the 2024–
 * 2026 results on the exceptional set, the inter-universal Teichmüller dispute, and where it stands.
 */
import type { LessonInfo } from './lesson-navigation';

export const ABC_PAGES: LessonInfo[] = [
  {
    slug: 'a-plus-b-equals-c',
    title: 'a + b = c',
    shortTitle: 'a + b = c',
    description:
      'Pick two numbers, add them, and factor all three with each prime in its own colour. Adding scrambles prime factors, and the abc conjecture says how badly',
    demoCount: 3,
  },
  {
    slug: 'the-radical',
    title: 'The Radical',
    shortTitle: 'The Radical',
    description:
      'rad(n) multiplies the distinct primes of n once each. Sieve it, meet the powerful numbers where it is smallest, and see how rad(n)/n is spread',
    demoCount: 3,
  },
  {
    slug: 'quality-and-hits',
    title: 'Quality and Hits',
    shortTitle: 'Quality and Hits',
    description:
      'A hit is a triple with rad(abc) < c, and its quality is log c / log rad(abc). Find every hit up to a million in the browser and recompute the record table',
    demoCount: 3,
  },
  {
    slug: 'infinitely-many-hits',
    title: 'Infinitely Many Hits',
    shortTitle: 'Infinitely Many',
    description:
      '1 + (3^(2^k) − 1) = 3^(2^k) is a hit for every k ≥ 1, because each squaring adds a factor of 2. Double the exponent and watch why the conjecture needs its ε',
    demoCount: 3,
  },
  {
    slug: 'polynomials-mason-stothers',
    title: 'The Theorem for Polynomials',
    shortTitle: 'Mason–Stothers',
    description:
      'For polynomials the abc statement is a theorem, with a one-page proof. Build polynomial triples, step through the Wronskian argument, and watch Fermat for polynomials fall out',
    demoCount: 3,
  },
  {
    slug: 'fermat-from-abc',
    title: 'Fermat from abc',
    shortTitle: 'Fermat',
    description:
      'A solution of xⁿ + yⁿ = zⁿ would be an abc triple of quality at least n/3. See why that rules out large n, and meet the ten known solutions of Fermat–Catalan',
    demoCount: 3,
  },
  {
    slug: 'powers-side-by-side',
    title: 'Powers Side by Side',
    shortTitle: 'Perfect Powers',
    description:
      'Perfect powers and powerful numbers that sit close together: 8 and 9, Catalan and Mihăilescu, Pillai’s gaps, and Hall’s cubes near squares',
    demoCount: 3,
  },
  {
    slug: 'szpiro-and-the-frey-curve',
    title: 'Szpiro and the Frey Curve',
    shortTitle: 'Frey Curve',
    description:
      'Every abc triple makes an elliptic curve whose discriminant is about (abc)² and whose conductor is about rad(abc). Compute both by Tate’s algorithm, and Szpiro’s ratio',
    demoCount: 3,
  },
  {
    slug: 'wieferich-and-other-consequences',
    title: 'Wieferich and Other Consequences',
    shortTitle: 'Consequences',
    description:
      'Search for the Wieferich primes 1093 and 3511, follow Silverman’s argument that abc gives infinitely many others, and test squarefree values of polynomials',
    demoCount: 3,
  },
  {
    slug: 'what-is-proved',
    title: 'What Is Proved',
    shortTitle: 'What Is Proved',
    description:
      'Without the conjecture, the best bound on c is exponential in a power of rad(abc). Plot the proved bounds against the real triples, and the constructions that beat rad(abc) by more than any constant',
    demoCount: 3,
  },
  {
    slug: 'hunting-for-triples',
    title: 'Hunting for Triples',
    shortTitle: 'The Search',
    description:
      'How ABC@Home found all 14,482,065 hits below 10¹⁸. Run the same idea in your browser, and compare its counts with the published ones',
    demoCount: 3,
  },
  {
    slug: 'almost-always-true',
    title: 'Almost Always True',
    shortTitle: 'Almost Always',
    description:
      'Count the triples with rad(abc) < c^(1−ε) up to X, live, and set them against de Bruijn’s classical bound and the 2024–2026 power savings',
    demoCount: 3,
  },
  {
    slug: 'mochizuki-and-iut',
    title: 'Mochizuki and IUT',
    shortTitle: 'Mochizuki',
    description:
      'Inter-universal Teichmüller theory, its 2021 publication, the Scholze–Stix objection to Corollary 3.12, and what Project LANA reported in July 2026',
    demoCount: 3,
  },
  {
    slug: 'where-it-stands',
    title: 'Where It Stands',
    shortTitle: 'Where It Stands',
    description:
      'A dated status board: what is proved, what abc implies and what is known without it, and the two Lean proofs of December 2026, checked by computer and not yet refereed',
    demoCount: 3,
  },
];
