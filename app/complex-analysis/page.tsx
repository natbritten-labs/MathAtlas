import Link from 'next/link';
import type { Metadata } from 'next';
import { moduleCountsText } from '@/lib/modules';
import {
  COMPLEX_ANALYSIS_PAGES,
  getTotalComplexDemos,
} from '@/lib/complex-analysis-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { ComplexAnalysisIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Complex Analysis | MathAtlas',
  description:
    'Interactive exploration of Complex Analysis - from complex numbers to conformal mappings. Learn through stunning domain coloring visualizations and hands-on demos.',
  keywords: [
    'complex analysis',
    'complex numbers',
    'domain coloring',
    'conformal mappings',
    'residue theorem',
    'contour integration',
    'mathematics education',
  ],
  openGraph: {
    title: 'Complex Analysis - Interactive Learning',
    description:
      `Explore Complex Analysis through ${moduleCountsText('complex-analysis')}. From complex arithmetic to conformal mappings.`,
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Complex Analysis - Interactive Learning',
    description:
      'Master Complex Analysis through visualization: domain coloring, contour integration, and the Residue Theorem.',
  },
};

export default function ComplexAnalysisOverview() {
  const totalDemos = getTotalComplexDemos();

  return (
    <ModuleOverviewLayout
      name="Complex Analysis"
      route="/complex-analysis"
      accentColor="orange"
      icon={<ComplexAnalysisIcon size={64} />}
      pages={COMPLEX_ANALYSIS_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Journey into the beautiful world of complex functions through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/real-analysis" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Real Analysis
        </Link>
        {' '}for the rigorous epsilon-delta foundations behind analytic functions,{' '}
        <Link href="/fourier" className="text-purple-600 dark:text-purple-400 hover:underline">
          Fourier Analysis
        </Link>
        {' '}for contour integration applied to evaluating Fourier transforms, and{' '}
        <Link href="/topology" className="text-purple-600 dark:text-purple-400 hover:underline">
          Topology
        </Link>
        {' '}for the role of winding numbers in the residue theorem.
      </p>
    </ModuleOverviewLayout>
  );
}
