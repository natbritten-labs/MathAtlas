import Link from 'next/link';
import type { Metadata } from 'next';
import {
  MODEL_THEORY_PAGES,
  getTotalModelTheoryDemos,
} from '@/lib/model-theory-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { ModelTheoryRoom } from '@/components/ModelTheory/Room/ModelTheoryRoom';
import { ModelTheoryIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('model-theory'),
  description:
    'Change the structure behind a logical sentence and see when its truth changes. Explore interpretations, quantifiers and elementary equivalence.',
  keywords: [
    'model theory',
    'first-order logic',
    'structures',
    'compactness theorem',
    'Löwenheim-Skolem',
    'types',
    'ultraproducts',
    'mathematics education',
  ],
  ...moduleShareMetadata('model-theory'),
};

export default function ModelTheoryOverview() {
  const totalDemos = getTotalModelTheoryDemos();

  return (
    <ModuleOverviewLayout
      name="Model Theory"
      route="/model-theory"
      accentColor="emerald"
      icon={<ModelTheoryIcon size={64} />}
      pages={MODEL_THEORY_PAGES}
      room={<ModelTheoryRoom />}
    >
      <p className="text-lg text-foreground/80">
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{totalDemos} interactive demos</strong>
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/logic" className="text-blue-600 dark:text-blue-400 hover:underline">
          Logic
        </Link>
        {' '}for formal languages and the satisfiability relation,{' '}
        <Link href="/set-theory" className="text-blue-600 dark:text-blue-400 hover:underline">
          Set Theory
        </Link>
        {' '}for cardinalities and ultraproducts, and{' '}
        <Link href="/category-theory" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Category Theory
        </Link>
        {' '}for categorical semantics and topoi.
      </p>
    </ModuleOverviewLayout>
  );
}
