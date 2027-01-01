import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { FunctionalAnalysisRoom } from '@/components/FunctionalAnalysis/Room/FunctionalAnalysisRoom';
import { FunctionalAnalysisIcon } from '@/components/shared/ModuleIcons';
import { FUNCTIONAL_ANALYSIS_PAGES } from '@/lib/functional-analysis-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('functional-analysis'),
  description:
    'Treat a whole function as one point. Bend the unit ball, cast the shadow of a function, hear an operator, and see what goes wrong in infinite dimensions.',
  keywords: [
    'functional analysis',
    'Hilbert space',
    'Banach space',
    'norm',
    'unit ball',
    'inner product',
    'orthogonal projection',
    'orthonormal basis',
    'compactness',
    'bounded operator',
    'dual space',
    'Riesz representation theorem',
    'Hahn–Banach theorem',
    'Baire category theorem',
    'uniform boundedness principle',
    'weak convergence',
    'compact operator',
    'Fredholm alternative',
    'spectrum of an operator',
    'spectral theorem',
    'pseudospectra',
    'Hofstadter butterfly',
    'distributions',
    'Dirac delta',
    'Sobolev space',
    'reproducing kernel',
    'self-adjoint operator',
    'invariant subspace problem',
    'Dvoretzky theorem',
  ],
  ...moduleShareMetadata('functional-analysis'),
};

export default function FunctionalAnalysisOverview() {
  return (
    <ModuleOverviewLayout name="Functional Analysis" route="/functional-analysis" accentColor="fuchsia" icon={<FunctionalAnalysisIcon size={64} />} pages={FUNCTIONAL_ANALYSIS_PAGES} room={<FunctionalAnalysisRoom />}>
      <p className="text-lg text-foreground/80">
        What happens to geometry when a single point is a whole function? Lengths, angles, shadows and eigenvectors survive
        the move to infinitely many dimensions. Compactness doesn’t, and neither does common sense. Here you draw the
        functions yourself, and measure them, slice them, project them and feed them to machines. Along the way you meet the
        theorems that hold the field together, with their proofs, and the questions that were answered, or claimed to be, in
        2026.
        <strong className="mt-2 block text-base text-module">{demoCount(getModule('functional-analysis'))} interactive demos</strong>
      </p>
      <p className="mt-3 text-sm text-muted-foreground">
        See also: <ModuleLink href="/real-analysis">Real Analysis</ModuleLink> for limits, compactness and functions without slopes,{' '}
        <ModuleLink href="/measure-theory">Measure Theory</ModuleLink> for the integral under every length here,{' '}
        <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for the same ideas in finitely many dimensions,{' '}
        <ModuleLink href="/fourier">Fourier Analysis</ModuleLink> for the most useful axes of all,{' '}
        <ModuleLink href="/topology">Topology</ModuleLink> for nearness without lengths,{' '}
        <ModuleLink href="/quantum-mechanics">Quantum Mechanics</ModuleLink> for the physics that speaks this language,{' '}
        <ModuleLink href="/machine-learning">Machine Learning</ModuleLink> for kernels at work,{' '}
        <ModuleLink href="/diff-equations">Differential Equations</ModuleLink> and <ModuleLink href="/partial-differential-equations">Partial Differential Equations</ModuleLink> for equations whose unknown is a function, and{' '}
        <ModuleLink href="/convexity-and-polytopes">Convexity and Polytopes</ModuleLink> for the shapes that unit balls can take.
      </p>
    </ModuleOverviewLayout>
  );
}
