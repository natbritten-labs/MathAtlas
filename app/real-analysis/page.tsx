import Link from 'next/link';
import type { Metadata } from 'next';
import { REAL_ANALYSIS_PAGES, getTotalRealAnalysisDemos } from '@/lib/real-analysis-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { RealAnalysisIcon } from '@/components/shared/ModuleIcons';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Real Analysis | MathAtlas',
  description:
    'Master the rigorous foundations of calculus through interactive visualizations. Learn epsilon-delta proofs, sequences, series, continuity, and integration.',
  keywords: [
    'real analysis',
    'calculus foundations',
    'epsilon delta',
    'sequences',
    'series',
    'continuity',
    'riemann integration',
    'mathematics',
  ],
  ...moduleShareMetadata('real-analysis'),
};

export default function RealAnalysisOverview() {
  return (
    <ModuleOverviewLayout
      name="Real Analysis"
      route="/real-analysis"
      accentColor="emerald"
      icon={<RealAnalysisIcon size={64} />}
      pages={REAL_ANALYSIS_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Master the rigorous foundations of calculus through{' '}
        <strong>{getTotalRealAnalysisDemos()} interactive visualizations</strong>.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/measure-theory" className="text-rose-600 dark:text-rose-400 hover:underline">
          Measure Theory
        </Link>
        {' '}for Lebesgue integration completing the Riemann picture,{' '}
        <Link href="/topology" className="text-purple-600 dark:text-purple-400 hover:underline">
          Topology
        </Link>
        {' '}for the metric and open-set structure underlying continuity, and{' '}
        <Link href="/complex-analysis" className="text-orange-600 dark:text-orange-400 hover:underline">
          Complex Analysis
        </Link>
        {' '}for the analytic functions that depend on these foundations.
      </p>
    </ModuleOverviewLayout>
  );
}
