import Link from 'next/link';
import type { Metadata } from 'next';
import { moduleCountsText } from '@/lib/modules';
import {
  CATEGORY_THEORY_PAGES,
  getTotalCategoryTheoryDemos,
} from '@/lib/category-theory-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { CategoryTheoryIcon } from '@/components/shared/ModuleIcons';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Category Theory (Visual Intro) | MathAtlas',
  description:
    'Interactive exploration of Category Theory — from objects and morphisms to the Yoneda Lemma and monads. Learn through drag-and-drop diagrams and animated compositions.',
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
    >
      <p className="text-lg text-foreground/80">
        The mathematics of mathematics — made visual through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>.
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
