/**
 * Proof Techniques Module Configuration
 */

interface ProofTechniquesPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const PROOF_TECHNIQUES_PAGES: ProofTechniquesPageInfo[] = [
  {
    slug: 'direct-proof',
    title: 'Direct Proof',
    shortTitle: 'Direct',
    description: 'Prove P → Q by assuming P and logically deriving Q step by step',
    demoCount: 3,
  },
  {
    slug: 'pigeonhole-principle',
    title: 'The Pigeonhole Principle',
    shortTitle: 'Pigeonhole',
    description: 'If n+1 pigeons fly into n holes, at least one hole has 2+ pigeons',
    demoCount: 3,
  },
  {
    slug: 'mathematical-induction',
    title: 'Mathematical Induction',
    shortTitle: 'Induction',
    description: 'Prove infinite statements using the domino effect',
    demoCount: 3,
  },
  {
    slug: 'well-ordering-principle',
    title: 'Well-Ordering Principle',
    shortTitle: 'Well-Ordering',
    description: 'Every non-empty set of positive integers has a smallest element',
    demoCount: 3,
  },
  {
    slug: 'proof-by-contradiction',
    title: 'Proof by Contradiction',
    shortTitle: 'Contradiction',
    description: 'Prove statements by showing their negation leads to impossibility',
    demoCount: 3,
  },
  {
    slug: 'proof-by-contrapositive',
    title: 'Proof by Contrapositive',
    shortTitle: 'Contrapositive',
    description: 'Prove P → Q by proving the equivalent ¬Q → ¬P',
    demoCount: 3,
  },
];

export function getProofTechniquesPageInfo(slug: string): ProofTechniquesPageInfo | undefined {
  return PROOF_TECHNIQUES_PAGES.find((p) => p.slug === slug);
}

export function getPreviousProofTechniquesPage(slug: string): ProofTechniquesPageInfo | undefined {
  const index = PROOF_TECHNIQUES_PAGES.findIndex((p) => p.slug === slug);
  if (index > 0) {
    return PROOF_TECHNIQUES_PAGES[index - 1];
  }
  return undefined;
}

export function getNextProofTechniquesPage(slug: string): ProofTechniquesPageInfo | undefined {
  const index = PROOF_TECHNIQUES_PAGES.findIndex((p) => p.slug === slug);
  if (index >= 0 && index < PROOF_TECHNIQUES_PAGES.length - 1) {
    return PROOF_TECHNIQUES_PAGES[index + 1];
  }
  return undefined;
}

export function getTotalProofTechniquesDemos(): number {
  return PROOF_TECHNIQUES_PAGES.reduce((sum, page) => sum + page.demoCount, 0);
}
