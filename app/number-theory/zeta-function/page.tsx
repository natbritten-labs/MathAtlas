import type { Metadata } from 'next';
import { NumberTheoryPageLayout } from '@/components/NumberTheory/NumberTheoryPageLayout';
import { ZetaDomainColoring } from '@/components/NumberTheory/ZetaDomainColoring';
import { EulerProductExplorer } from '@/components/NumberTheory/EulerProductExplorer';
import { ZetaZeroExplorer } from '@/components/NumberTheory/ZetaZeroExplorer';
import { ExplicitFormulaDemo } from '@/components/NumberTheory/ExplicitFormulaDemo';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/NumberTheory/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';

export const metadata: Metadata = {
  title: 'The Riemann Zeta Function | Number Theory',
  description:
    'Explore the most important function in number theory: domain coloring, the Euler product, zeta zeros, and the explicit formula for primes.',
};

export default function ZetaFunctionPage() {
  return (
    <NumberTheoryPageLayout slug="zeta-function">
      {/* Introduction */}
      <PageHeader title="The Most Important Function" theme="amber">
        <p>
          One function, &zeta;(s), ties the whole numbers to the primes, and its zeros decide
          where the primes fall. Where those zeros lie is the Riemann Hypothesis.
        </p>
      </PageHeader>

      {/* Demo 1: Domain Coloring */}
      <section className="space-y-4">
        <SectionHeader
          title="Zeta Function Domain Coloring"
          theme="amber"
          description={
            <p className="mb-0">
              Colour shows the angle of &zeta;(s) and brightness its size. Find the zeros where
              all colours meet, and check them against the dashed line Re(s) = 1/2.
            </p>
          }
        />
        <ZetaDomainColoring />
        <DeepDive title="Zeta Function Domain Coloring" accentColor="amber">
          <p>
            The <strong>Riemann zeta function</strong> &zeta;(s) = &Sigma; n<sup>-s</sup> is
            arguably the most important function in all of mathematics. Euler discovered that it
            equals an infinite product over primes, revealing a profound connection between
            the additive structure of integers and the multiplicative structure of primes.
          </p>
          <p>
            Riemann&apos;s 1859 paper showed that the zeros of &zeta;(s) control the distribution of
            primes. The <strong>Riemann Hypothesis</strong> &mdash; that all non-trivial zeros have
            real part 1/2 &mdash; was the most famous unsolved problem in mathematics until its
            machine-checked proof in November 2026. This page
            connects directly to <em>Complex Analysis</em> (domain coloring, analytic continuation)
            and <em>Real Analysis</em> (series convergence).
          </p>
          <p>
            Visualize &zeta;(s) on the complex plane using <strong>domain coloring</strong>:
            hue represents the argument and brightness represents the magnitude. Zeros appear
            where all colors converge. The dashed line marks Re(s) = 1/2 &mdash; the critical
            line where the Riemann Hypothesis places all non-trivial zeros.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Euler Product */}
      <section className="space-y-4">
        <SectionHeader
          title="The Euler Product"
          theme="amber"
          description={
            <p className="mb-0">
              Add primes to the product one at a time and watch it close in on &zeta;(s).
            </p>
          }
        />
        <EulerProductExplorer />
        <DeepDive title="The Euler Product" accentColor="amber">
          <p>
            Euler&apos;s stunning discovery: &zeta;(s) = &Pi;<sub>p prime</sub> 1/(1 - p<sup>-s</sup>).
            Adding one prime at a time to the product, watch it converge to &zeta;(s). This
            formula is <em>the</em> bridge between the zeta function and prime numbers.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Zeta Zeros */}
      <section className="space-y-4">
        <SectionHeader
          title="Zeros on the Critical Line"
          theme="yellow"
          description={
            <p className="mb-0">
              Follow the curve along the critical line: each sign change is a zero of &zeta;.
              Click the red dots to inspect individual zeros.
            </p>
          }
        />
        <ZetaZeroExplorer />
        <DeepDive title="Zeros on the Critical Line" accentColor="amber">
          <p>
            The Hardy Z-function tracks &zeta;(1/2 + it) along the critical line. Each sign
            change corresponds to a zero of &zeta;. Click the red dots to explore individual
            zeros. Over 10 trillion zeros have been computed &mdash; all on the critical line,
            as the Riemann Hypothesis, proved in November 2026, requires.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Explicit Formula */}
      <section className="space-y-4">
        <SectionHeader
          title="The Explicit Formula"
          theme="yellow"
          description={
            <p className="mb-0">
              Slide the zero count from 0 to 30 and watch the smooth Li(x) curve grow the jumps
              and wiggles of &pi;(x).
            </p>
          }
        />
        <ExplicitFormulaDemo />
        <DeepDive title="The Explicit Formula" accentColor="amber">
          <p>
            The deepest result in analytic number theory: each zeta zero contributes an
            oscillatory correction to the prime counting function &pi;(x). Slide the zero
            count from 0 to 30 and watch the smooth Li(x) curve develop the jumps and
            wiggles of &pi;(x). <em>The zeros of zeta literally control where primes appear.</em>
          </p>
        </DeepDive>
      </section>

      {/* Key takeaways */}
      <SummaryCard title="Key Takeaways" theme="green">
        <ul className="space-y-1 list-disc list-inside">
          <li>Domain coloring reveals the analytic structure of &zeta;(s)</li>
          <li>The Euler product connects &zeta; directly to prime numbers</li>
          <li>Non-trivial zeros lie on the critical line (Riemann Hypothesis)</li>
          <li>The explicit formula reconstructs &pi;(x) from zeta zeros</li>
        </ul>
      </SummaryCard>
    </NumberTheoryPageLayout>
  );
}
