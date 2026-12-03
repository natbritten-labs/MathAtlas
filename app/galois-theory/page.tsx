import Link from 'next/link';
import type { Metadata } from 'next';
import { moduleCountsText } from '@/lib/modules';
import {
  GALOIS_THEORY_PAGES,
  getTotalGaloisTheoryDemos,
} from '@/lib/galois-theory-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { GaloisTheoryIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Galois Theory | MathAtlas',
  description:
    `Interactive exploration of Galois Theory — from the quest for polynomial formulas to the unsolvable quintic. ${moduleCountsText('galois-theory')}.`,
  keywords: [
    'galois theory',
    'field extensions',
    'splitting fields',
    'galois group',
    'fundamental theorem',
    'solvability',
    'cyclotomic',
    'abstract algebra',
    'mathematics education',
  ],
  openGraph: {
    title: 'Galois Theory - Interactive Learning',
    description:
      `Explore Galois Theory through ${moduleCountsText('galois-theory')}. From Babylonian quadratics to the unsolvable quintic.`,
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Galois Theory - Interactive Learning',
    description:
      'Master Galois Theory through visualization: field extensions, the fundamental theorem, and why quintics can\'t be solved.',
  },
};

export default function GaloisTheoryOverview() {
  const totalDemos = getTotalGaloisTheoryDemos();

  return (
    <ModuleOverviewLayout
      name="Galois Theory"
      route="/galois-theory"
      accentColor="purple"
      icon={<GaloisTheoryIcon size={64} />}
      pages={GALOIS_THEORY_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Journey through one of mathematics&apos; most beautiful theories via{' '}
        <strong>{totalDemos} interactive demonstrations</strong>. Trace the
        4000-year quest from Babylonian quadratics to Abel and Galois,
        build field extensions, explore the fundamental correspondence
        between subgroups and subfields, and see why the quintic cannot be
        solved by radicals.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/rings-and-fields" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Rings &amp; Fields
        </Link>
        {' '}for the field extensions that Galois theory classifies,{' '}
        <Link href="/group-theory" className="text-teal-600 dark:text-teal-400 hover:underline">
          Group Theory
        </Link>
        {' '}for the subgroup-subfield correspondence at its heart, and{' '}
        <Link href="/number-theory" className="text-amber-600 dark:text-amber-400 hover:underline">
          Number Theory
        </Link>
        {' '}for the classical problems Galois theory finally settled.
      </p>
    </ModuleOverviewLayout>
  );
}
