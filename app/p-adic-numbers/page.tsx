import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import {
  P_ADIC_NUMBERS_PAGES,
  getTotalPAdicNumbersDemos,
} from '@/lib/p-adic-numbers-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { PAdicNumbersIcon } from '@/components/shared/ModuleIcons';
import { PAdicNumbersRoom } from '@/components/PAdicNumbers/Room/PAdicNumbersRoom';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('p-adic-numbers'),
  description:
    'Pick a prime and see which numbers become neighbors in the p-adic metric. Explore convergent series and lift roots with Hensel’s lemma.',
  keywords: [
    'p-adic numbers',
    'ultrametric',
    'p-adic valuation',
    'Hensel\'s lemma',
    'Ostrowski\'s theorem',
    'number theory',
    'mathematics education',
  ],
  ...moduleShareMetadata('p-adic-numbers'),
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
      room={<PAdicNumbersRoom />}
    >
      <p className="text-lg text-foreground/80">
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{totalDemos} interactive demos</strong>
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/number-theory">
          Number Theory
        </ModuleLink>
        {' '}for the arithmetic that motivates studying p-adic completions,{' '}
        <Link href="/rings-and-fields" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Rings &amp; Fields
        </Link>
        {' '}for Hensel&apos;s lemma and finite extensions of Q<sub>p</sub>,{' '}
        <ModuleLink href="/number-systems">Number Systems</ModuleLink> for how they fit beside the other kinds of number, and{' '}
        <Link href="/real-analysis" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Real Analysis
        </Link>
        {' '}for the alternative metric completion of the rationals.
      </p>
    </ModuleOverviewLayout>
  );
}
