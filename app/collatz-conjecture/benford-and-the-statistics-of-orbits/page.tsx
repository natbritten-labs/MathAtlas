import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CollatzConjecturePageLayout } from '@/components/CollatzConjecture/CollatzConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { LeadingDigits } from '@/components/CollatzConjecture/Benford/LeadingDigits';
import { MantissaCircle } from '@/components/CollatzConjecture/Benford/MantissaCircle';
import { StoppingTimeBell } from '@/components/CollatzConjecture/Benford/StoppingTimeBell';

export const metadata: Metadata = {
  title: 'Benford and the Statistics of Orbits | The Collatz Conjecture | MathAtlas',
  description:
    'The leading digits of hailstone orbits follow Benford’s law, as Lagarias and Soundararajan proved for most starts, and total stopping times spread like a random walk’s first passage. Both measured live on real orbits, with chi-squared, discrepancy and the normal curve.',
};

const LINK = 'text-module hover:underline';

export default function BenfordPage() {
  return (
    <CollatzConjecturePageLayout slug="benford-and-the-statistics-of-orbits">
      <PageHeader title="Benford and the Statistics of Orbits" theme="blue">
        <p>
          A single Collatz orbit is completely determined, yet its statistics look like those of coin flips. About 30% of the values in a long orbit begin with the digit
          1 and under 5% with 9, the pattern known as Benford’s law, and Jeffrey Lagarias and Kannan Soundararajan proved in 2006 that this holds for most starts. The
          number of steps to reach 1 spreads around 6.95 ln n exactly as a random walk’s first passage would. The demos measure both on real orbits.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Leading Digits"
          theme="blue"
          description={
            <p>
              Type a start and count the leading digits of every value in its orbit: under the shortcut map, under the full map, or the odd values only. Blue bars are the
              orbit; pink circles are Benford’s frequencies log₁₀(1 + 1/d).
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <LeadingDigits />
        </ClientOnly>
        <Formula>P(leading digit = d) = log₁₀(1 + 1/d), &nbsp; d = 1, 2, …, 9</Formula>
        <DeepDive title="Benford’s law" accentColor="blue">
          <p>
            Simon Newcomb noticed in 1881 that the early pages of books of logarithm tables were more worn than the later ones, and Frank Benford collected thousands of
            examples in 1938, from river areas to street addresses. A sequence of positive numbers follows Benford’s law exactly when log₁₀ of its terms is uniformly
            distributed mod 1 (Diaconis, 1977): the share starting with digit d is then the length of the interval [log₁₀ d, log₁₀(d + 1)), which is log₁₀(1 + 1/d). The
            powers of 2 follow it because log₁₀ 2 is irrational; the whole numbers 1, 2, 3, … do not, because their logarithms crowd towards the top of each decade.
          </p>
          <p>
            Each shortcut step of a Collatz orbit adds log₁₀(3/2) or log₁₀(1/2) to the logarithm, give or take a tiny correction. If the choices were coin flips, the sum would
            spread evenly around the mantissa circle. Alex Kontorovich and Steven J. Miller (Acta Arithmetica 120, 2005) proved a Benford law for ratios of the odd
            values of an orbit to its start, in a double limit, for bases B with log₂ B irrational of finite Diophantine type, such as 10. Lagarias and Soundararajan then treated all the iterates, in every base.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Mantissa Circle"
          theme="blue"
          description={
            <p>
              Place each value at the angle log₁₀ x mod 1 round a circle. The arc for leading digit 1 is 30% of the circle, the arc for 9 under 5%, so a sequence is Benford
              when its points spread evenly. Compare an orbit with powers of 2 and 3, the coin-flip model, and the whole numbers.
            </p>
          }
        />
        <ClientOnly minHeight={680}>
          <MantissaCircle />
        </ClientOnly>
        <Theorem kind="Theorem" name="Lagarias and Soundararajan, J. London Math. Soc. 74 (2006)" accent="blue">
          Let B ≥ 2 be an integer base, N ≥ 1 and X ≥ 2<sup>N</sup>. Every start x₀ ≤ X, except at most c(B)N<sup>−1/36</sup>X of them, has first N iterates x₁, …, x
          <sub>N</sub> under the shortcut map T whose base-B logarithms have discrepancy at most 2N<sup>−1/36</sup> mod 1.
        </Theorem>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The discrepancy bounds, for every interval at once, how far the share of logarithms landing in it is from its length, so a small discrepancy means approximately
          Benford leading digits, and leading blocks of digits, in base B. The exponent 1/36 makes the statement weak in practice: 2N<sup>−1/36</sup> only drops below 1
          when N passes 2³⁶, about 69 billion. The orbits in these demos are much closer to Benford than the theorem guarantees.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="How Long Orbits Take"
          theme="blue"
          description={
            <p>
              Run random starts of the size you choose all the way to 1 and measure how far each total stopping time is from 6.952 ln n, scaled by √(ln n). The blue
              histogram is the data; the pink curve is the random walk’s prediction.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <StoppingTimeBell />
        </ClientOnly>
        <Formula>
          σ<sub>∞</sub>(n) ≈ (2 / ln(4/3)) · ln n ± 10.07 √(ln n), &nbsp; 2 / ln(4/3) ≈ 6.95212
        </Formula>
        <DeepDive title="Where the constants come from" accentColor="blue">
          <p>
            Model each shortcut step as multiplying by 3/2 or by 1/2 with equal chance. Then ln x performs a random walk whose steps have mean μ = ½ ln(3/4) ≈ −0.1438 and
            variance s² = (ln 3)²/4 ≈ 0.3017. A walk with negative drift starting at ln n first reaches 0 after about ln n/|μ| steps, which is 6.952 ln n, and the spread of
            that first passage time has variance about ln n · s²/|μ|³, giving the standard deviation 10.07 √(ln n); this spread constant is this page’s own calculation from the coin-flip model, not a figure from the literature. The constant 2/ln(4/3) ≈ 6.95212 appears in the
            stochastic models of Lagarias and Allan Weiss (Annals of Applied Probability, 1992) and of Alexander Borovkov and Dietmar Pfeifer (2000).
          </p>
          <p>
            Counted in steps of the full map, where each odd step is 3n + 1 followed by a separate halving, the average becomes 3/ln(4/3) ≈ 10.43 per unit of ln n. The model of
            Lagarias and Weiss also predicts that for large n no start needs more than about 42 ln n shortcut steps, a prediction about the record-holders; see{' '}
            <Link href="/collatz-conjecture/hailstone-flights" className={LINK}>
              Hailstone Flights
            </Link>{' '}
            for the records themselves.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>The leading digits of a long orbit follow Benford’s law: about 30.1% start with 1, 4.6% with 9.</li>
          <li>Benford’s law is the statement that logarithms are evenly spread mod 1; each orbit step adds log₁₀(3/2) or log₁₀(1/2), both irrational.</li>
          <li>Lagarias and Soundararajan (2006) proved it for the first N iterates of most starts, with discrepancy at most 2N<sup>−1/36</sup>.</li>
          <li>Total stopping times average 6.952 ln n shortcut steps and spread by about 10.07 √(ln n), the first-passage spread of the coin-flip model as computed on this page.</li>
          <li>These are statistics of most orbits. None of them rules out a single orbit that never comes down.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/collatz-conjecture/why-it-should-be-true" className={LINK}>
            Why It Should Be True
          </Link>{' '}
          for the random-walk model,{' '}
          <Link href="/collatz-conjecture/almost-all" className={LINK}>
            Almost All
          </Link>{' '}
          for what the statistics let mathematicians prove, and <ModuleLink href="/statistics/counts-and-chi-squared">Statistics: Counts and Chi-Squared</ModuleLink> and{' '}
          <ModuleLink href="/probability/central-limit">Probability: the Central Limit Theorem</ModuleLink> for the tests and the bell curve.
        </p>
      </SummaryCard>
    </CollatzConjecturePageLayout>
  );
}
