import type { Metadata } from 'next';
import { NumberTheoryPageLayout } from '@/components/NumberTheory/NumberTheoryPageLayout';
import { PrimeCountingFunctionPlot } from '@/components/NumberTheory/PrimeCountingFunctionPlot';
import { PrimeGapsExplorer } from '@/components/NumberTheory/PrimeGapsExplorer';
import { PrimeSpiralVisualizer } from '@/components/NumberTheory/PrimeSpiralVisualizer';
import { BertrandsPostulateDemo } from '@/components/NumberTheory/BertrandsPostulateDemo';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/NumberTheory/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';

export const metadata: Metadata = {
  title: 'Prime Distribution & the Prime Counting Function | Number Theory',
  description:
    'Explore how primes thin out among integers, the Prime Number Theorem, prime gaps, and spiral visualizations.',
};

export default function PrimeDistributionPage() {
  return (
    <NumberTheoryPageLayout slug="prime-distribution">
      {/* Introduction */}
      <PageHeader title="How Are Primes Distributed?" theme="amber">
        <p>
          Primes thin out as numbers grow, yet they never run dry. Up close they look random;
          from far away they follow a smooth, predictable curve.
        </p>
      </PageHeader>

      {/* Demo 1: Prime Counting Function */}
      <section className="space-y-4">
        <SectionHeader
          title="The Prime Counting Function"
          theme="amber"
          description={
            <p className="mb-0">
              Slide x and compare the staircase &pi;(x) with x/ln(x) and Li(x). Notice how much
              closer Li(x) hugs the count.
            </p>
          }
        />
        <PrimeCountingFunctionPlot />
        <DeepDive title="The Prime Counting Function" accentColor="amber">
          <p>
            Primes become rarer as numbers grow, but <em>how much</em> rarer? The <strong>Prime
            Number Theorem</strong> (proved independently by Hadamard and de la Vallée-Poussin
            in 1896) gives the answer: the number of primes up to x is approximately x/ln(x).
          </p>
          <p>
            But while the global trend is smooth, the local behavior of primes is wildly
            irregular. Prime gaps fluctuate unpredictably, and geometric arrangements of primes
            reveal mysterious patterns that remain unexplained to this day.
          </p>
          <p>
            The function &pi;(x) counts primes up to x. Compare it with two
            approximations: x/ln(x) (crude but famous) and Li(x), the logarithmic integral
            (far more accurate). Watch them converge as x grows &mdash; this
            is the Prime Number Theorem in action.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Prime Gaps */}
      <section className="space-y-4">
        <SectionHeader
          title="Prime Gaps"
          theme="amber"
          description={
            <p className="mb-0">
              Look at the gaps between consecutive primes, then switch to the histogram. Twin
              primes, with gap 2, keep turning up.
            </p>
          }
        />
        <PrimeGapsExplorer />
        <DeepDive title="Prime Gaps" accentColor="amber">
          <p>
            The gaps between consecutive primes reveal the local irregularity beneath the
            smooth global trend. <strong>Twin primes</strong> (gap 2) are the closest pairs,
            while large gaps also appear. The twin prime conjecture &mdash; that there
            are infinitely many twin primes &mdash; remains one of the great open problems.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Prime Spirals */}
      <section className="space-y-4">
        <SectionHeader
          title="Prime Spirals"
          theme="yellow"
          description={
            <p className="mb-0">
              Each n sits at angle 2&pi;&radic;n and radius &radic;n. Look for the curved lines
              of primes, then compare with the Archimedes spiral.
            </p>
          }
        />
        <PrimeSpiralVisualizer />
        <DeepDive title="Prime Spirals" accentColor="amber">
          <p>
            Beyond the Ulam spiral, other geometric arrangements reveal different prime
            patterns. The <strong>Sacks spiral</strong> places n at angle 2&pi;&radic;n
            and radius &radic;n, producing striking radial lines of primes that correspond
            to quadratic polynomials.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Bertrand's Postulate */}
      <section className="space-y-4">
        <SectionHeader
          title="Bertrand's Postulate"
          theme="yellow"
          description={
            <p className="mb-0">
              Slide n and look between n and 2n. There is always at least one prime there.
            </p>
          }
        />
        <BertrandsPostulateDemo />
        <DeepDive title="Bertrand's Postulate" accentColor="amber">
          <p>
            Despite their irregularity, primes are never too sparse: for every n &gt; 1,
            there is always a prime between n and 2n. This was conjectured by Bertrand
            (1845) and proved by Chebyshev (1850), with a famously elegant proof later
            given by Erdős at age 19.
          </p>
        </DeepDive>
      </section>

      {/* Key takeaways */}
      <SummaryCard title="Key Takeaways" theme="green">
        <ul className="space-y-1 list-disc list-inside">
          <li>The Prime Number Theorem: &pi;(x) ~ x/ln(x)</li>
          <li>Prime gaps and the twin prime conjecture</li>
          <li>Geometric patterns in spiral arrangements</li>
          <li>Bertrand&apos;s Postulate: primes are always nearby</li>
        </ul>
      </SummaryCard>
    </NumberTheoryPageLayout>
  );
}
