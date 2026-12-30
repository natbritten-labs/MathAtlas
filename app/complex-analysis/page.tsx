import type { Metadata } from 'next';
import { ComplexAnalysisRoom } from '@/components/ComplexAnalysis/Room/ComplexAnalysisRoom';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { ComplexAnalysisIcon } from '@/components/shared/ModuleIcons';
import { COMPLEX_ANALYSIS_PAGES } from '@/lib/complex-analysis-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('complex-analysis'),
  description:
    'Type a complex function and see it in colour. Draw a loop and check the residue theorem on it, draw a shape and map it to the disc, and turn a circle into a wing.',
  keywords: [
    'complex analysis',
    'complex numbers',
    'phase portrait',
    'domain coloring',
    'roots of unity',
    'branch cut',
    'Riemann surface',
    'Cauchy–Riemann equations',
    'harmonic functions',
    'contour integration',
    'Cauchy integral formula',
    'Liouville’s theorem',
    'Taylor series',
    'Laurent series',
    'essential singularity',
    'Picard’s theorem',
    'residue theorem',
    'argument principle',
    'Rouché’s theorem',
    'Nyquist criterion',
    'Möbius transformation',
    'Riemann sphere',
    'Riemann mapping theorem',
    'conformal mapping',
    'Joukowsky aerofoil',
    'analytic continuation',
    'gamma function',
    'monodromy',
  ],
  ...moduleShareMetadata('complex-analysis'),
};

export default function ComplexAnalysisOverview() {
  return (
    <ModuleOverviewLayout name="Complex Analysis" route="/complex-analysis" accentColor="orange" icon={<ComplexAnalysisIcon size={64} />} pages={COMPLEX_ANALYSIS_PAGES} room={<ComplexAnalysisRoom />}>
      <p className="text-lg text-foreground/80">
        What happens to calculus when numbers can turn as well as stretch? Ask that a function have a derivative, the same in every direction, and everything else is forced. Its values on a loop fix its values inside. Knowing it on a scrap of the plane
        means knowing it everywhere it can go. Hard real integrals come down to counting a few points. Type functions, draw loops and shapes, and check each theorem as numbers, across{' '}
        <strong>{demoCount(getModule('complex-analysis'))} interactive demonstrations</strong> computed from whatever you choose.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also: <ModuleLink href="/real-analysis">Real Analysis</ModuleLink> for limits and convergence,{' '}
        <ModuleLink href="/vector-calculus">Vector Calculus</ModuleLink> for line integrals and Green’s theorem,{' '}
        <ModuleLink href="/fourier">Fourier</ModuleLink> for complex exponentials at work,{' '}
        <ModuleLink href="/topology">Topology</ModuleLink> for winding numbers,{' '}
        <ModuleLink href="/hyperbolic-geometry">Hyperbolic Geometry</ModuleLink> for Möbius maps as motions,{' '}
        <ModuleLink href="/fluids">Fluid Dynamics</ModuleLink> for real flows, and{' '}
        <ModuleLink href="/riemann-hypothesis">Riemann Hypothesis</ModuleLink> for the zeta function.
      </p>
    </ModuleOverviewLayout>
  );
}
