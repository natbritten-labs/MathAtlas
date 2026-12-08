import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { DiophantineApproximationPageLayout } from '@/components/DiophantineApproximation/DiophantineApproximationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { GaussKuzmin } from '@/components/DiophantineApproximation/Metric/GaussKuzmin';
import { KhinchinLevy } from '@/components/DiophantineApproximation/Metric/KhinchinLevy';
import { KhintchineCounts } from '@/components/DiophantineApproximation/Metric/KhintchineCounts';

export const metadata: Metadata = {
  title: 'Almost Every Number | Diophantine Approximation | MathAtlas',
  description:
    'Sample random real numbers and test the metric theory live: the Gauss–Kuzmin distribution of partial quotients, Khinchin’s and Lévy’s constants against π, e and √2, Khintchine’s theorem for convergent and divergent series, and the Duffin–Schaeffer conjecture proved by Koukoulopoulos and Maynard.',
};

const LINK = 'text-module hover:underline';

export default function MetricTheoryPage() {
  return (
    <DiophantineApproximationPageLayout slug="metric-theory">
      <PageHeader title="Almost Every Number" theme="teal">
        <p>
          Questions about one particular number, π or ∛2, are usually very hard. Questions about a typical number are often easy. Pick a real number at
          random and, with probability 1, its continued fraction obeys exact statistical laws, its irrationality exponent is 2, and whether it has
          infinitely many approximations within ψ(q)/q depends, for decreasing ψ, only on whether Σψ(q) diverges. This is the metric theory, which measures sets of numbers
          instead of studying them one at a time.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Gauss–Kuzmin Law"
          theme="teal"
          description={
            <p>
              Expand thousands of random numbers into continued fractions and count how often each partial quotient appears. Then compare with a formula
              Gauss wrote down in 1812.
            </p>
          }
        />
        <ClientOnly minHeight={520}>
          <GaussKuzmin />
        </ClientOnly>
        <DeepDive title="Gauss’s problem" accentColor="teal">
          <p>
            In a letter to Laplace in 1812, Gauss stated that for a random x in (0, 1), the chance that its n-th continued-fraction remainder is below t
            tends to log₂(1 + t) as n grows, without saying how he proved it. That gives P(aₙ = k) → log₂(1 + 1/(k(k + 2))): 41.5% for 1, 17.0% for 2, 9.3%
            for 3. Rodion Kuzmin published the first proof in 1928, and Paul Lévy an independent one in 1929 with a better error term. The density
            1/((1 + t) log 2) is invariant under the Gauss map t ↦ 1/t − ⌊1/t⌋, which shifts a continued fraction one term along; the law says that this
            map mixes, so that the terms behave like a stationary random sequence.
          </p>
          <p>
            Since P(a ≥ k) is about 1/(k log 2), the mean of the partial quotients is infinite, but their geometric mean is not. Aleksandr Khinchin
            proved in 1935 that for almost every number it tends to K = ∏ (1 + 1/(k(k + 2)))<sup>log₂ k</sup> = 2.685452…, now called Khinchin’s constant.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Typical and Special Numbers"
          theme="teal"
          description={
            <p>
              Two almost-everywhere constants, tested on particular numbers from two thousand certain digits: the geometric mean of the partial
              quotients, and the growth rate (log qₙ)/n of the denominators.
            </p>
          }
        />
        <ClientOnly minHeight={520}>
          <KhinchinLevy />
        </ClientOnly>
        <DeepDive title="What almost every says, and does not say" accentColor="teal">
          <p>
            Lévy (1936) showed that (log qₙ)/n tends to π²/(12 log 2) = 1.186569… for almost every number, so the convergents gain about 1.03 decimal
            digits of accuracy per term. The exceptions form a set of Lebesgue measure zero (see{' '}
            <Link href="/measure-theory/lebesgue-measure" className={LINK}>
              Lebesgue measure
            </Link>
            ), and every number you can name may well be among them. All rational numbers are, and so are all quadratic irrationals, whose continued
            fractions repeat, and e, whose partial quotients follow a pattern. For π, ζ(3) and ∛2 the computations look typical, but nothing is proved.
          </p>
          <p>
            The badly approximable numbers, whose partial quotients stay bounded, are a striking exception set: measure zero, yet Vojtěch Jarník showed in
            1928 that they have Hausdorff dimension 1, as large as a set of reals can have. They include the golden ratio, the hardest number to approximate
            (see{' '}
            <Link href="/diophantine-approximation/the-golden-ratio-is-hardest" className={LINK}>
              The Golden Ratio Is Hardest
            </Link>
            ), and the sets with partial quotients up to N are fractals whose dimension creeps up to 1 as N grows; the{' '}
            <Link href="/fractals/fractal-geometry" className={LINK}>
              Fractals
            </Link>{' '}
            module explains Hausdorff dimension.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Khintchine’s Theorem"
          theme="teal"
          description={
            <p>
              Fix a target ψ(q) and count, for random α, the q with ‖qα‖ &lt; ψ(q). A divergent series gives counts that climb for ever; a convergent one
              gives counts that stop. Then count reduced fractions only.
            </p>
          }
        />
        <ClientOnly minHeight={540}>
          <KhintchineCounts />
        </ClientOnly>
        <DeepDive title="Khintchine, Duffin–Schaeffer, Koukoulopoulos–Maynard" accentColor="teal">
          <p>
            Aleksandr Khintchine proved in 1924: if ψ is decreasing, then ‖qα‖ &lt; ψ(q) has infinitely many solutions for almost every α when Σ ψ(q)
            diverges, and for almost no α when it converges. The convergent half is the Borel–Cantelli lemma: the set of α with ‖qα‖ &lt; ψ(q) has measure
            2ψ(q), and if those measures have a finite sum, almost every α lies in only finitely many of the sets. The divergent half is the hard one,
            because the sets for different q overlap, and it is where monotonicity is used. With ψ(q) = 1/(q log q) the counts grow, slowly, like
            log log q; with 1/(q log² q) they stop; so Roth-type exponents 2 + ε are reached by almost no number.
          </p>
          <p>
            Richard Duffin and Albert Schaeffer (1941) showed that the monotonicity cannot simply be dropped. They built a ψ, supported on denominators
            with many small prime factors, with Σ ψ(q) = ∞ but almost no α having infinitely many solutions: the fractions p/q for different q were mostly
            the same fractions in disguise, so the sets overlapped almost completely. Counting only fractions in lowest terms removes the disguise, and they
            conjectured that then the right test is whether Σ ψ(q)·φ(q)/q diverges, with φ Euler’s totient. Patrick Gallagher (1961) showed the answer is
            always measure 0 or 1. Dimitris Koukoulopoulos and James Maynard proved the conjecture in full (arXiv, July 2019; Annals of Mathematics 192,
            2020), by turning the overlap problem into a question about graphs of integers sharing many prime factors. Maynard’s Fields Medal
            citation in 2022 names Diophantine approximation among his contributions.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>For almost every number, partial quotient k appears with frequency log₂(1 + 1/(k(k + 2))): the Gauss–Kuzmin law.</li>
          <li>Almost every number has geometric mean of partial quotients 2.685452… (Khinchin) and (log qₙ)/n → π²/(12 log 2) (Lévy).</li>
          <li>π looks typical in every computation; nobody has proved it is. e and the quadratic irrationals are provably not.</li>
          <li>Khintchine (1924): Σψ(q) decides, for decreasing ψ. Without monotonicity, the Duffin–Schaeffer criterion Σψ(q)φ(q)/q decides (Koukoulopoulos–Maynard, 2019).</li>
          <li>Badly approximable numbers have measure zero but full Hausdorff dimension (Jarník, 1928).</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/diophantine-approximation/irrationality-measures" className={LINK}>
            Irrationality Measures
          </Link>{' '}
          for the exponents of particular constants,{' '}
          <Link href="/diophantine-approximation/littlewoods-conjecture" className={LINK}>
            Littlewood’s Conjecture
          </Link>{' '}
          for the metric theory of two numbers at once, and the{' '}
          <Link href="/real-analysis" className={LINK}>
            Real Analysis
          </Link>{' '}
          module for limits and series.
        </p>
      </SummaryCard>
    </DiophantineApproximationPageLayout>
  );
}
