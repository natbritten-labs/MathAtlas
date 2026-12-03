import Link from 'next/link';
import type { Metadata } from 'next';
import {
  P_ADIC_NUMBERS_PAGES,
  getTotalPAdicNumbersDemos,
} from '@/lib/p-adic-numbers-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { PAdicNumbersIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'p-adic Numbers | MathAtlas',
  description:
    'Explore p-adic numbers through interactive demonstrations. From p-adic expansions and ultrametric spaces to Hensel\'s lemma and Ostrowski\'s theorem.',
  keywords: [
    'p-adic numbers',
    'ultrametric',
    'p-adic valuation',
    'Hensel\'s lemma',
    'Ostrowski\'s theorem',
    'number theory',
    'mathematics education',
  ],
  openGraph: {
    title: 'p-adic Numbers - Interactive Learning',
    description:
      'Master p-adic numbers through interactive demonstrations. From ultrametric spaces to the p-adic universe.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'p-adic Numbers - Interactive Learning',
    description:
      'Learn p-adic numbers through interactive visualization and hands-on exploration.',
  },
};

export default function PAdicNumbersOverview() {
  const totalDemos = getTotalPAdicNumbersDemos();

  return (
    <ModuleOverviewLayout
      name="p-adic Numbers"
      route="/p-adic-numbers"
      accentColor="amber"
      icon={<PAdicNumbersIcon size={64} />}
      pages={P_ADIC_NUMBERS_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Explore the hidden universe of p-adic numbers through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/number-theory" className="text-module hover:underline">
          Number Theory
        </Link>
        {' '}for the arithmetic that motivates studying p-adic completions,{' '}
        <Link href="/rings-and-fields" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Rings &amp; Fields
        </Link>
        {' '}for Hensel&apos;s lemma and finite extensions of Q<sub>p</sub>, and{' '}
        <Link href="/real-analysis" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Real Analysis
        </Link>
        {' '}for the alternative metric completion of the rationals.
      </p>
    </ModuleOverviewLayout>
  );
}
