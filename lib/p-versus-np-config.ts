/**
 * P versus NP Module Configuration
 * Defines the structure and navigation for the P versus NP pages
 *
 * One question — if a solution can be checked quickly, can it be found
 * quickly? — taken seriously for a whole module. Where the Computational
 * Complexity module introduces the question, this one goes inside it: the
 * machines it is stated on, the theorem that makes one problem stand for all,
 * the reasons every known proof technique fails, and everything that turns on
 * the answer. Each idea is something the reader runs.
 */

interface PvsNPPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const PNP_PAGES: PvsNPPageInfo[] = [
  {
    slug: 'what-is-a-computation',
    title: 'What Is a Computation?',
    shortTitle: 'Machines',
    description:
      'Before asking how hard a problem is, pin down what solving it means. Program a Turing machine, count its steps, and meet the argument that gives more time strictly more power',
    demoCount: 3,
  },
  {
    slug: 'checkable-answers',
    title: 'Problems with Checkable Answers',
    shortTitle: 'NP',
    description:
      'NP is the class of puzzles whose solutions are easy to check. Hand a verifier a certificate, watch a machine guess, and notice how much harder it is to certify that no solution exists',
    demoCount: 3,
  },
  {
    slug: 'cook-levin',
    title: 'The Cook–Levin Theorem',
    shortTitle: 'Cook–Levin',
    description:
      'Any checkable problem can be rewritten as one giant logic formula. Watch a machine’s whole computation compiled into clauses, solved, and decoded back into the run',
    demoCount: 3,
  },
  {
    slug: 'the-web-of-reductions',
    title: 'The Web of Reductions',
    shortTitle: 'Reductions',
    description:
      'Thousands of hard problems turn out to be one problem in disguise. Follow an instance through a chain of translations and carry its solution all the way back',
    demoCount: 3,
  },
  {
    slug: 'between-and-beyond',
    title: 'Between and Beyond',
    shortTitle: 'The Zoo',
    description:
      'If P ≠ NP there are problems that are neither easy nor complete. Graph isomorphism and factoring live in that twilight, and above NP a tower of harder classes rises',
    demoCount: 3,
  },
  {
    slug: 'circuits',
    title: 'Circuits and Lower Bounds',
    shortTitle: 'Circuits',
    description:
      'Almost every function needs an enormous circuit, yet nobody can name one that does. Count gates, find the smallest circuit for every small function, watch parity defeat shallow circuits, and see why the determinant is easy and the permanent is not',
    demoCount: 4,
  },
  {
    slug: 'the-barriers',
    title: 'The Barriers',
    shortTitle: 'Barriers',
    description:
      'Three theorems that explain fifty years of failure. Whole families of proof techniques provably cannot separate P from NP, and you can build the worlds that show it',
    demoCount: 3,
  },
  {
    slug: 'randomness',
    title: 'Does Randomness Help?',
    shortTitle: 'Randomness',
    description:
      'Flip coins and some problems get dramatically easier. Test a polynomial identity with one random point, find primes by chance, and see why most theorists think the coins are unnecessary',
    demoCount: 3,
  },
  {
    slug: 'interactive-proofs',
    title: 'Proofs as Conversations',
    shortTitle: 'Interaction',
    description:
      'Let the verifier ask questions and proofs become far more powerful. Catch a lying prover with the sum-check protocol, and prove you know a colouring without revealing it',
    demoCount: 3,
  },
  {
    slug: 'hardness-of-approximation',
    title: 'Hardness of Approximation',
    shortTitle: 'PCP',
    description:
      'If the best answer is out of reach, how close can you get? Sometimes arbitrarily close, sometimes not one percent better than guessing. The PCP theorem says why',
    demoCount: 3,
  },
  {
    slug: 'cryptography',
    title: 'Secrets and One-Way Functions',
    shortTitle: 'Cryptography',
    description:
      'Every online secret rests on a problem being hard. Multiply primes in a blink and fail to undo it, then tour the five worlds we might be living in',
    demoCount: 3,
  },
  {
    slug: 'quantum',
    title: 'Would a Quantum Computer Help?',
    shortTitle: 'Quantum',
    description:
      'Quantum computers break factoring, but probably not NP. Run Shor’s period finding and Grover’s search, and see why a square-root speed-up is all unstructured search allows',
    demoCount: 3,
  },
  {
    slug: 'if-p-equals-np',
    title: 'If P Equals NP',
    shortTitle: 'If P = NP',
    description:
      'Suppose it were true. Finding a proof would be as easy as checking one, and every optimisation problem would yield. Or would it — at n to the hundredth power?',
    demoCount: 4,
  },
  {
    slug: 'the-state-of-play',
    title: 'The State of Play',
    shortTitle: 'State of Play',
    description:
      'What is proved, what is believed, and what happened lately. The strongest lower bounds known, the approaches still alive, and how to read a claimed proof',
    demoCount: 3,
  },
];

export function getPnpPageInfo(slug: string): PvsNPPageInfo | undefined {
  return PNP_PAGES.find((p) => p.slug === slug);
}

function getPnpPageIndex(slug: string): number {
  return PNP_PAGES.findIndex((p) => p.slug === slug);
}

export function getPreviousPnpPage(slug: string): PvsNPPageInfo | null {
  const index = getPnpPageIndex(slug);
  return index > 0 ? PNP_PAGES[index - 1] : null;
}

export function getNextPnpPage(slug: string): PvsNPPageInfo | null {
  const index = getPnpPageIndex(slug);
  return index >= 0 && index < PNP_PAGES.length - 1 ? PNP_PAGES[index + 1] : null;
}

export function getTotalPnpDemos(): number {
  return PNP_PAGES.reduce((sum, p) => sum + p.demoCount, 0);
}
