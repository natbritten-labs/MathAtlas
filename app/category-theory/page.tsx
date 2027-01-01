import Link from 'next/link';
import type { Metadata } from 'next';
import {
  CATEGORY_THEORY_PAGES,
  getTotalCategoryTheoryDemos,
} from '@/lib/category-theory-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { CategoryTheoryRoom } from '@/components/CategoryTheory/Room/CategoryTheoryRoom';
import { CategoryTheoryIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('category-theory'),
  description:
    'Compose arrows, map one category into another and test whether a diagram commutes. Build intuition for functors, natural transformations and limits.',
  keywords: [
    'category theory',
    'functors',
    'natural transformations',
    'Yoneda lemma',
    'adjunctions',
    'monads',
    'commutative diagrams',
    'mathematics education',
  ],
  ...moduleShareMetadata('category-theory'),
};

export default function CategoryTheoryOverview() {
  const totalDemos = getTotalCategoryTheoryDemos();

  return (
    <ModuleOverviewLayout
      name="Category Theory"
      route="/category-theory"
      accentColor="indigo"
      icon={<CategoryTheoryIcon size={64} />}
      pages={CATEGORY_THEORY_PAGES}
      room={<CategoryTheoryRoom />}
    >
      <p className="text-lg text-foreground/80">
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{totalDemos} interactive demos</strong>
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/algebraic-geometry" className="text-violet-600 dark:text-violet-400 hover:underline">
          Algebraic Geometry
        </Link>
        {' '}for schemes-as-functors and representable functors in practice,{' '}
        <Link href="/algebraic-topology" className="text-rose-600 dark:text-rose-400 hover:underline">
          Algebraic Topology
        </Link>
        {' '}for the homology and homotopy functors that built the field, and{' '}
        <Link href="/representation-theory" className="text-rose-600 dark:text-rose-400 hover:underline">
          Representation Theory
        </Link>
        {' '}for functors from groups to vector spaces.
      </p>
    </ModuleOverviewLayout>
  );
}
