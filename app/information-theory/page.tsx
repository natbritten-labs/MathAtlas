import Link from 'next/link';
import type { Metadata } from 'next';
import {
  INFORMATION_THEORY_PAGES,
  getTotalInformationTheoryDemos,
} from '@/lib/information-theory-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { InformationTheoryIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Information Theory | MathAtlas',
  description:
    'Shannon\'s mathematical theory of communication — entropy, mutual information, source coding, channel capacity, error-correcting codes, and rate-distortion.',
  keywords: [
    'information theory',
    'shannon entropy',
    'mutual information',
    'channel capacity',
    'source coding',
    'huffman',
    'error correcting codes',
    'hamming',
    'reed solomon',
    'KL divergence',
    'rate distortion',
    'mathematics education',
  ],
  openGraph: {
    title: 'Information Theory - Interactive Learning',
    description:
      'From entropy to channel capacity — Shannon\'s theorems made visual.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Information Theory - Interactive Learning',
    description:
      'Entropy, mutual information, source coding, channel capacity, error-correcting codes — visualized.',
  },
};

export default function InformationTheoryOverview() {
  const totalDemos = getTotalInformationTheoryDemos();

  return (
    <ModuleOverviewLayout
      name="Information Theory"
      route="/information-theory"
      accentColor="amber"
      icon={<InformationTheoryIcon size={64} />}
      pages={INFORMATION_THEORY_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Shannon&apos;s mathematical theory of communication. Through{' '}
        <strong>{totalDemos} interactive demonstrations</strong> covering
        entropy, mutual information, source coding, channel capacity, error
        correction, and the rate-distortion frontier, see the math that
        makes every modem, codec, and compressor possible.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/probability" className="text-blue-600 dark:text-blue-400 hover:underline">
          Probability
        </Link>
        {' '}for the random variables underneath every entropy,{' '}
        <Link href="/algorithms" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Algorithms
        </Link>
        {' '}for information-theoretic complexity bounds, and{' '}
        <Link href="/machine-learning" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Machine Learning
        </Link>
        {' '}for KL divergence and cross-entropy as loss functions.
      </p>
    </ModuleOverviewLayout>
  );
}
