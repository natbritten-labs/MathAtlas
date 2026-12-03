import Link from 'next/link';
import type { Metadata } from 'next';
import {
  MODEL_THEORY_PAGES,
  getTotalModelTheoryDemos,
} from '@/lib/model-theory-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { ModelTheoryIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Model Theory | MathAtlas',
  description:
    "Explore model theory through interactive demonstrations. From structures and languages to ultraproducts and Łoś's theorem.",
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
  openGraph: {
    title: 'Model Theory - Interactive Learning',
    description:
      "Master model theory through interactive demonstrations. From structures to ultraproducts and Łoś's theorem.",
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Model Theory - Interactive Learning',
    description:
      'Learn model theory through interactive visualization and hands-on exploration.',
  },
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
    >
      <p className="text-lg text-foreground/80">
        Explore the bridge between syntax and semantics through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>.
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
