import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import {
  INFORMATION_THEORY_PAGES,
  getTotalInformationTheoryDemos,
} from '@/lib/information-theory-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { InformationTheoryIcon } from '@/components/shared/ModuleIcons';
import { InformationTheoryRoom } from '@/components/InformationTheory/Room/InformationTheoryRoom';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('information-theory'),
  description:
    'Compress a message, send it through a noisy channel and measure how much information survives. Explore Shannon entropy and error correction.',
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
  ...moduleShareMetadata('information-theory'),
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
      room={<InformationTheoryRoom />}
    >
      <p className="text-lg text-foreground/80">
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{totalDemos} interactive demos</strong>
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
        {' '}for information-theoretic complexity bounds,{' '}
        <ModuleLink href="/how-language-models-work">How Language Models Work</ModuleLink>
        {' '}for bits of surprise as the score of a language model, and{' '}
        <Link href="/machine-learning" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Machine Learning
        </Link>
        {' '}for KL divergence and cross-entropy as loss functions.
      </p>
    </ModuleOverviewLayout>
  );
}
