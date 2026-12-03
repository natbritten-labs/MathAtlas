/**
 * Information Theory Learning Path Configuration
 *
 * Math-first lessons centered on Shannon's foundational machinery:
 * entropy, mutual information, source coding, channel capacity,
 * error correction, and the asymptotic equipartition property.
 */

interface InformationTheoryPageInfo {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  demoCount: number;
}

export const INFORMATION_THEORY_PAGES: InformationTheoryPageInfo[] = [
  {
    slug: 'shannon-entropy',
    title: 'Shannon Entropy',
    shortTitle: 'Entropy',
    description:
      'H(X) = −Σ p log p. The fundamental measure of uncertainty in a probability distribution.',
    demoCount: 4,
  },
  {
    slug: 'mutual-information',
    title: 'Joint, Conditional & Mutual Information',
    shortTitle: 'Mutual Info',
    description:
      'How much knowing one variable tells you about another. The chain rule for entropy.',
    demoCount: 3,
  },
  {
    slug: 'source-coding',
    title: 'Source Coding & Huffman',
    shortTitle: 'Huffman',
    description:
      'Shannon\'s first theorem: entropy is the optimal compression bound. Huffman codes come within one bit of it.',
    demoCount: 3,
  },
  {
    slug: 'aep',
    title: 'The Asymptotic Equipartition Property',
    shortTitle: 'AEP',
    description:
      'Long sequences from a source are almost certainly typical — and almost equally probable.',
    demoCount: 3,
  },
  {
    slug: 'channel-capacity',
    title: 'Channel Capacity',
    shortTitle: 'Capacity',
    description:
      'Shannon\'s noisy channel coding theorem: the maximum reliable rate of information through noise.',
    demoCount: 3,
  },
  {
    slug: 'error-correction',
    title: 'Error-Correcting Codes',
    shortTitle: 'ECC',
    description:
      'Hamming codes, decoding spheres, and Reed-Solomon. Recovery from corruption.',
    demoCount: 3,
  },
  {
    slug: 'differential-entropy',
    title: 'Differential Entropy & Maximum Entropy',
    shortTitle: 'Max Entropy',
    description:
      'Continuous entropy h(X) = −∫ f log f. Why the Gaussian is nature\'s default distribution.',
    demoCount: 3,
  },
  {
    slug: 'kl-divergence',
    title: 'KL Divergence',
    shortTitle: 'KL',
    description:
      'The cost in extra bits of coding for the wrong distribution. Cross-entropy and the bridge to ML.',
    demoCount: 3,
  },
  {
    slug: 'rate-distortion',
    title: 'Rate-Distortion Theory',
    shortTitle: 'Rate-Distortion',
    description:
      'Lossy compression: the best rate achievable at a given distortion. The math behind JPEG and MP3.',
    demoCount: 3,
  },
];

export function getInformationTheoryPageInfo(
  slug: string
): InformationTheoryPageInfo | undefined {
  return INFORMATION_THEORY_PAGES.find((p) => p.slug === slug);
}

function getInformationTheoryPageIndex(slug: string): number {
  return INFORMATION_THEORY_PAGES.findIndex((p) => p.slug === slug);
}

export function getPreviousInformationTheoryPage(
  slug: string
): InformationTheoryPageInfo | null {
  const index = getInformationTheoryPageIndex(slug);
  return index > 0 ? INFORMATION_THEORY_PAGES[index - 1] : null;
}

export function getNextInformationTheoryPage(
  slug: string
): InformationTheoryPageInfo | null {
  const index = getInformationTheoryPageIndex(slug);
  return index >= 0 && index < INFORMATION_THEORY_PAGES.length - 1
    ? INFORMATION_THEORY_PAGES[index + 1]
    : null;
}

export function getTotalInformationTheoryDemos(): number {
  return INFORMATION_THEORY_PAGES.reduce(
    (sum, page) => sum + page.demoCount,
    0
  );
}
