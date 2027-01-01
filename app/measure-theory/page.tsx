import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { MeasureTheoryRoom } from '@/components/MeasureTheory/Room/MeasureTheoryRoom';
import { MeasureTheoryIcon } from '@/components/shared/ModuleIcons';
import { MEASURE_THEORY_PAGES } from '@/lib/measure-theory-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('measure-theory'),
  description:
    'Trap the area of any shape between boxes, climb the Devil’s Staircase, turn one ball into two, and see how Lebesgue’s integral goes where Riemann’s cannot.',
  keywords: [
    'measure theory',
    'Lebesgue measure',
    'Lebesgue integral',
    'Riemann vs Lebesgue',
    'sigma-algebra',
    'outer measure',
    'Carathéodory',
    'Cantor set',
    'Cantor function',
    'Devil’s Staircase',
    'fat Cantor set',
    'Vitali set',
    'non-measurable set',
    'Banach–Tarski paradox',
    'measurable function',
    'dominated convergence theorem',
    'monotone convergence theorem',
    'Fatou’s lemma',
    'almost everywhere',
    'convergence in measure',
    'Egorov’s theorem',
    'Fubini’s theorem',
    'Radon–Nikodym theorem',
    'Lp spaces',
    'Hölder’s inequality',
    'Minkowski’s inequality',
    'Hausdorff measure',
    'Hausdorff dimension',
    'Borel–Cantelli lemma',
    'zero–one law',
    'ergodic theorem',
    'Poincaré recurrence',
    'Arnold’s cat map',
  ],
  ...moduleShareMetadata('measure-theory'),
};

export default function MeasureTheoryOverview() {
  return (
    <ModuleOverviewLayout
      name="Measure Theory"
      route="/measure-theory"
      accentColor="rose"
      icon={<MeasureTheoryIcon size={64} />}
      pages={MEASURE_THEORY_PAGES}
      room={<MeasureTheoryRoom />}
    >
      <p className="text-lg text-foreground/80">
        Everyone knows what the area of a table is. What is the area of a cloud of dust, or the length of all the fractions? Around 1900 Émile Borel and Henri Lebesgue found an answer that covers nearly every set, and with it a better integral. Here you can work with both, in{' '}
        <strong>{demoCount(getModule('measure-theory'))} interactive demonstrations</strong>. Trap a snowflake between boxes, climb a stair that rises only on a set of length 0, cut a ball into pieces that make two balls, and find the functions whose limits slip away from the integral. Then put the theory to use on the
        dimension of fractals, on coins tossed for ever, and on a picture that is stirred until it returns.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/real-analysis">Real Analysis</ModuleLink> for limits and Riemann’s integral,{' '}
        <ModuleLink href="/set-theory">Set Theory</ModuleLink> for infinite sets and the axiom of choice,{' '}
        <ModuleLink href="/probability">Probability</ModuleLink> for chance at work,{' '}
        <ModuleLink href="/fourier">Fourier Analysis</ModuleLink> for what L<sup>2</sup> is used for,{' '}
        <ModuleLink href="/functional-analysis">Functional Analysis</ModuleLink> for the geometry of such spaces,{' '}
        <ModuleLink href="/fractals">Fractals</ModuleLink> for sets with a dimension between whole numbers,{' '}
        <ModuleLink href="/kakeya-conjecture">The Kakeya Conjecture</ModuleLink> for sets of area 0 that hold a needle in every direction, and{' '}
        <ModuleLink href="/billiards">Billiards</ModuleLink> for paths that fill a table evenly.
      </p>
    </ModuleOverviewLayout>
  );
}
