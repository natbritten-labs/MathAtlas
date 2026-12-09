import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import {
  REPRESENTATION_THEORY_PAGES,
  getTotalRepresentationTheoryDemos,
} from '@/lib/representation-theory-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { RepresentationTheoryIcon } from '@/components/shared/ModuleIcons';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Representation Theory | MathAtlas',
  description:
    'Interactive exploration of Representation Theory - character tables, irreducible representations, Young tableaux, and Schur\'s lemma. Learn through stunning visualizations.',
  keywords: [
    'representation theory',
    'character table',
    'irreducible representation',
    'Young tableaux',
    'Schur lemma',
    'group representation',
    'symmetric group',
    'mathematics education',
  ],
  ...moduleShareMetadata('representation-theory'),
};

export default function RepresentationTheoryOverview() {
  const totalDemos = getTotalRepresentationTheoryDemos();

  return (
    <ModuleOverviewLayout
      name="Representation Theory"
      route="/representation-theory"
      accentColor="rose"
      icon={<RepresentationTheoryIcon size={64} />}
      pages={REPRESENTATION_THEORY_PAGES}
    >
      <p className="text-lg text-foreground/80">
        See abstract groups come alive through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>. Build character
        tables, watch symmetries act on vector spaces, construct Young tableaux,
        and decompose representations into irreducible building blocks.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/group-theory" className="text-teal-600 dark:text-teal-400 hover:underline">
          Group Theory
        </Link>
        {' '}for the abstract groups being represented,{' '}
        <Link href="/linear-algebra" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Linear Algebra
        </Link>
        {' '}for the vector spaces and matrices that representations live in, and{' '}
        <ModuleLink href="/lie-groups">
          Lie Groups
        </ModuleLink>
        {' '}for representations of continuous symmetry groups.
      </p>
    </ModuleOverviewLayout>
  );
}
