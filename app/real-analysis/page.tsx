import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { RealAnalysisRoom } from '@/components/RealAnalysis/Room/RealAnalysisRoom';
import { RealAnalysisIcon } from '@/components/shared/ModuleIcons';
import { demoCount, getModule } from '@/lib/modules';
import { REAL_ANALYSIS_PAGES } from '@/lib/real-analysis-config';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('real-analysis'),
  description:
    'Fight an epsilon-delta duel over a function you type, zoom into a curve without a slope, rearrange a series to any sum and ride a space-filling curve.',
  keywords: [
    'real analysis',
    'epsilon delta',
    'limits',
    'completeness',
    'Dedekind cuts',
    'Cauchy sequences',
    'limsup and liminf',
    'Bolzano-Weierstrass theorem',
    'Heine-Borel theorem',
    'infinite series',
    'Riemann rearrangement theorem',
    'uniform continuity',
    'intermediate value theorem',
    'Conway base 13 function',
    'mean value theorem',
    'Weierstrass function',
    'nowhere differentiable function',
    'Riemann integral',
    'fundamental theorem of calculus',
    'uniform convergence',
    'power series',
    'bump function',
    'Weierstrass approximation theorem',
    'Bernstein polynomials',
    'Runge phenomenon',
    'Banach fixed-point theorem',
    'Picard iteration',
    'space-filling curve',
    'Hilbert curve',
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
      room={<RealAnalysisRoom />}
    >
      <p className="text-lg text-foreground/80">
        Calculus works. Why? And what happens when a function is strange enough to break its habits? This is a cabinet of such functions, each with the theorem that tames it: a curve that shakes at every scale, a sum that changes when you
        reorder it, a staircase that hugs a circle and never gets shorter, a line that fills a square. In <strong>{demoCount(getModule('real-analysis'))} interactive demonstrations</strong> you type the functions, draw the curves and
        name the tolerances. Where a demo says “for every x”, it has checked every x, with bounds and not with samples. Where it could not tell, it says so.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/differential-calculus">Differential Calculus</ModuleLink> for working with slopes,{' '}
        <ModuleLink href="/measure-theory">Measure Theory</ModuleLink> for the integral after Riemann’s,{' '}
        <ModuleLink href="/topology">Topology</ModuleLink> for continuity without distances,{' '}
        <ModuleLink href="/functional-analysis">Functional Analysis</ModuleLink> for spaces whose points are functions,{' '}
        <ModuleLink href="/complex-analysis">Complex Analysis</ModuleLink> for a world where one derivative brings all the others,{' '}
        <ModuleLink href="/fourier">Fourier Analysis</ModuleLink> for building functions from waves,{' '}
        <ModuleLink href="/fractals">Fractals</ModuleLink> for more shapes that stay rough,{' '}
        <ModuleLink href="/number-systems">Number Systems</ModuleLink> for what else can count as a number, and{' '}
        <ModuleLink href="/diff-equations">Differential Equations</ModuleLink> for curves that obey a rule.
      </p>
    </ModuleOverviewLayout>
  );
}
