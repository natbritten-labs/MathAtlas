import Link from 'next/link';
import type { Metadata } from 'next';
import {
  COMPLEX_ANALYSIS_PAGES,
  getTotalComplexDemos,
} from '@/lib/complex-analysis-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { ComplexAnalysisIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('complex-analysis'),
  description:
    'See how a complex function bends a grid and colors the plane. Trace a contour around a pole and connect its integral to the residue inside.',
  keywords: [
    'complex analysis',
    'complex numbers',
    'domain coloring',
    'conformal mappings',
    'residue theorem',
    'contour integration',
    'mathematics education',
  ],
  ...moduleShareMetadata('complex-analysis'),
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
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{totalDemos} interactive demos</strong>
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
