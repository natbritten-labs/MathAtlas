import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { FunctionsIcon } from '@/components/shared/ModuleIcons';
import { FUNCTIONS_PAGES } from '@/lib/functions-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Functions and Their Graphs | MathAtlas',
  description:
    'Learn functions by moving them. Type any formula and see its graph, drag lines, parabolas, roots and poles, shift and stretch curves, work a slide rule, meet e and logarithms, and fit formulas to real data from Boyle, Kleiber, the tides and the US census.',
  keywords: [
    'functions and graphs',
    'domain and range',
    'slope and intercept',
    'graph transformations',
    'completing the square',
    'quadratic formula',
    'polynomial roots',
    'fractional exponents',
    'rational functions',
    'asymptotes',
    'composition of functions',
    'inverse functions',
    'exponential growth',
    'half-life',
    'the number e',
    'logarithms',
    'slide rule',
    'Napier',
    'Briggs',
    'log-log plot',
    'power law',
    'Kleiber’s law',
    'Boyle’s law',
    'sine wave',
    'curve fitting',
    'logistic curve',
    'extrapolation',
  ],
  ...moduleShareMetadata('functions'),
};

export default function FunctionsOverview() {
  return (
    <ModuleOverviewLayout name="Functions and Their Graphs" route="/functions" accentColor="orange" icon={<FunctionsIcon size={64} />} pages={FUNCTIONS_PAGES}>
      <p className="text-lg text-foreground/80">
        How does one quantity depend on another? The height of a ball depends on the time since it was thrown; the length of a day depends on the date; the pressure of
        trapped air depends on the space it is squeezed into. A function is a rule that says exactly how, and its graph is a picture of the rule. A few families of
        curves turn up again and again, and once you know their shapes you can often name the rule from the picture. All you need to bring is arithmetic and a
        willingness to let a letter stand for a number. Across <strong>{demoCount(getModule('functions'))} interactive demonstrations</strong> you can type any
        formula and see it drawn, drag lines, parabolas and roots, stretch and flip graphs, multiply on a working slide rule, find out what a logarithm is for, and fit
        curves to real measurements, from Robert Boyle’s trapped air to the tides in Boston harbour.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also: <ModuleLink href="/set-theory">Set Theory</ModuleLink> for functions between any two collections of things,{' '}
        <ModuleLink href="/geometry">Geometry and Trigonometry</ModuleLink> for circles, sine and cosine,{' '}
        <ModuleLink href="/differential-calculus">Differential Calculus</ModuleLink> for the slope of a curve at a point,{' '}
        <ModuleLink href="/statistics">Statistics</ModuleLink> for fitting data that scatters,{' '}
        <ModuleLink href="/fourier">Fourier</ModuleLink> for building any shape out of waves,{' '}
        <ModuleLink href="/cycles-and-chaos">Cycles and Chaos</ModuleLink> for what repeated rules can do, and{' '}
        <ModuleLink href="/diff-equations">Differential Equations</ModuleLink> for rules about how fast things change.
      </p>
    </ModuleOverviewLayout>
  );
}
