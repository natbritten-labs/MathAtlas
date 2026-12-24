/**
 * Hodge Conjecture Module Configuration
 * Defines the structure and navigation for the Hodge Conjecture pages
 *
 * One of the seven Millennium Prize problems, and still open: which holes in a shape cut out by
 * polynomial equations are traced by smaller shapes cut out by equations? The module builds every
 * ingredient the reader needs and computes it live: holes and loops on surfaces of any genus,
 * integrals that see them, harmonic forms found by heat flow, the Hodge decomposition, complex
 * structure, the Hodge diamond, algebraic cycles, the case Lefschetz proved, and where it stands.
 */

interface HodgePageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const HODGE_PAGES: HodgePageInfo[] = [
  {
    slug: 'the-question',
    title: 'Shapes Made of Equations',
    shortTitle: 'The Question',
    description:
      'Polynomial equations cut out curves and surfaces with holes in them. Some holes are traced by smaller shapes made of equations, and some, it seems, need not be. The Hodge conjecture says exactly which, and this lesson lays out the question',
    demoCount: 3,
  },
  {
    slug: 'counting-holes',
    title: 'Counting Holes',
    shortTitle: 'Holes and Loops',
    description:
      'A surface with g holes carries exactly 2g independent loops that cannot be shrunk away. Draw loops on doughnuts and pretzels, slide them, add them, and find the 2g loops a computer picks out',
    demoCount: 3,
  },
  {
    slug: 'integrals-that-see-holes',
    title: 'Integrals That See Holes',
    shortTitle: 'Integrals',
    description:
      'Integrate a flow round a loop and the answer can stay the same however the loop is moved: the integral sees only the hole. Gradients see nothing, and the numbers left over are the periods',
    demoCount: 3,
  },
  {
    slug: 'the-smoothest-representative',
    title: 'The Smoothest Representative',
    shortTitle: 'Harmonic Forms',
    description:
      'Every hole has a best flow round it, the one with the least energy. Let heat flow smooth any flow on a surface and watch it settle on that harmonic form, as Hodge proved it always does',
    demoCount: 3,
  },
  {
    slug: 'splitting-a-flow',
    title: 'Splitting a Flow in Three',
    shortTitle: 'Hodge Decomposition',
    description:
      'Any flow on a closed surface is a gradient plus a rotation plus a harmonic part, uniquely. Split flows on surfaces of every genus and count the harmonic part: it is twice the number of holes',
    demoCount: 3,
  },
  {
    slug: 'turning-by-a-right-angle',
    title: 'Turning by a Right Angle',
    shortTitle: 'Complex Structure',
    description:
      'Turning each arrow a quarter-turn sends harmonic flows to harmonic flows, and doing it twice reverses them. That is a complex structure, and it splits the 2g harmonic forms into g holomorphic forms and their g reflections',
    demoCount: 3,
  },
  {
    slug: 'the-hodge-diamond',
    title: 'The Hodge Diamond',
    shortTitle: 'Hodge Diamond',
    description:
      'In higher dimensions the holes split by type (p, q), and the numbers of each fill a diamond with built-in symmetries. Compute the diamonds of curves, K3 surfaces, the quintic threefold and products, and see where Hodge classes can live',
    demoCount: 3,
  },
  {
    slug: 'algebraic-cycles',
    title: 'Cycles Cut Out by Equations',
    shortTitle: 'Algebraic Cycles',
    description:
      'A curve inside a surface, or any subvariety, traces a hole of its own, and that hole is always of the balanced type (p, p). The Hodge conjecture asks for the converse: is every such class made of subvarieties?',
    demoCount: 3,
  },
  {
    slug: 'the-lefschetz-theorem',
    title: 'The Case Lefschetz Proved',
    shortTitle: 'Lefschetz (1,1)',
    description:
      'For divisors the answer is yes, by Lefschetz in 1924. Move two lattices and count the curves on a product of elliptic curves as it jumps from 2 to 3 to 4, and see why every threefold follows',
    demoCount: 3,
  },
  {
    slug: 'hodge-classes-are-rare',
    title: 'Hodge Classes Are Rare',
    shortTitle: 'Rare and Special',
    description:
      'Deform a variety and its Hodge classes mostly vanish, surviving only on special loci that are dense but thin. Hunt for them, and meet the exotic classes on abelian fourfolds that no divisor explains',
    demoCount: 3,
  },
  {
    slug: 'why-integers-fail',
    title: 'Why Integers Are Not Enough',
    shortTitle: 'Integers Fail',
    description:
      'Hodge first asked for integer coefficients, and that version is false. See holes that integrals cannot see, follow the counterexamples of Atiyah, Hirzebruch and Kollár, and see why the conjecture needs the variety to be algebraic',
    demoCount: 3,
  },
  {
    slug: 'where-it-stands',
    title: 'Where It Stands',
    shortTitle: 'Where It Stands',
    description:
      'Proved for divisors, curves and every threefold, and for all abelian fourfolds since 2025. A proof for abelian varieties with complex multiplication, claimed by an AI system in 2026, has a Lean version but no referee yet, and the conjecture is open in general. What is known, what is claimed, and what a proof would bring',
    demoCount: 3,
  },
];

export function getHodgePageInfo(slug: string): HodgePageInfo | undefined {
  return HODGE_PAGES.find((page) => page.slug === slug);
}

export function getNextHodgePage(currentSlug: string): HodgePageInfo | undefined {
  const currentIndex = HODGE_PAGES.findIndex((page) => page.slug === currentSlug);
  if (currentIndex === -1 || currentIndex === HODGE_PAGES.length - 1) return undefined;
  return HODGE_PAGES[currentIndex + 1];
}

export function getPreviousHodgePage(currentSlug: string): HodgePageInfo | undefined {
  const currentIndex = HODGE_PAGES.findIndex((page) => page.slug === currentSlug);
  if (currentIndex <= 0) return undefined;
  return HODGE_PAGES[currentIndex - 1];
}

export function getTotalHodgeDemos(): number {
  return HODGE_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
