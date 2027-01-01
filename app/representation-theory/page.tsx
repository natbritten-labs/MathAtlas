import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import {
  REPRESENTATION_THEORY_PAGES,
  getTotalRepresentationTheoryDemos,
} from '@/lib/representation-theory-config';
import { RepresentationTheoryRoom } from '@/components/RepresentationTheory/Room/RepresentationTheoryRoom';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { RepresentationTheoryIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('representation-theory'),
  description:
    'Turn group elements into matrices, inspect character tables and break a representation into irreducible pieces. See symmetry through linear algebra.',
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
      room={<RepresentationTheoryRoom />}
    >
      <p className="text-lg text-foreground/80">
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{totalDemos} interactive demos</strong>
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
