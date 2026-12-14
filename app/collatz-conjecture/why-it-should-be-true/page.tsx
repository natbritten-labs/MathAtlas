import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CollatzConjecturePageLayout } from '@/components/CollatzConjecture/CollatzConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { ThreeQuartersDemo } from '@/components/CollatzConjecture/WhyItShouldBeTrue/ThreeQuartersDemo';
import { WalkVsOrbit } from '@/components/CollatzConjecture/WhyItShouldBeTrue/WalkVsOrbit';
import { PredictedStoppingTimes } from '@/components/CollatzConjecture/WhyItShouldBeTrue/PredictedStoppingTimes';

export const metadata: Metadata = {
  title: 'Why It Should Be True | The Collatz Conjecture | MathAtlas',
  description:
    'Each odd step multiplies by about 3/4 on average, so orbits should drift down. Random walks against real trajectories, and predicted stopping times against the data.',
};

const LINK = 'text-module hover:underline';

export default function WhyItShouldBeTruePage() {
  return (
    <CollatzConjecturePageLayout slug="why-it-should-be-true">
      <PageHeader title="Why It Should Be True" theme="blue">
        <p>
          An odd step multiplies a number by about 3, and a halving divides it by 2. If odd and even values turned up at random, which wins? Counting carefully, the halvings
          do: on average an orbit shrinks by a factor of 3/4 from one odd number to the next. That simple heuristic predicts how long orbits take to reach 1, and the
          predictions match the data closely. It is not a proof, and the demos show both why it convinces and where it stops.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Three-Quarters Rule"
          theme="blue"
          description={
            <p>
              After an odd n comes 3n + 1, which is even, and then some number of halvings before the next odd value. Sample random odd numbers of any size and count those
              halvings: one about half the time, two a quarter of the time, three an eighth, and so on.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <ThreeQuartersDemo />
        </ClientOnly>
        <Formula>
          next odd value = (3n + 1)/2ᵃ, &nbsp; with a = k for a share 2⁻ᵏ of odd n, &nbsp; so E[a] = 1·½ + 2·¼ + 3·⅛ + … = 2
        </Formula>
        <p className="text-sm leading-relaxed text-muted-foreground">
          So from one odd number to the next the size is multiplied by 3/2ᵃ, and on the logarithmic scale the average change is log 3 − 2 log 2 = log(3/4), a factor of 3/4.
          The shares really are exact over a full cycle of residues: 3n + 1 is divisible by exactly 2ᵏ for one residue class of odd n modulo 2ᵏ⁺¹. What is not known is
          whether a single orbit visits those classes as evenly as a random sample does.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Orbits as Random Walks"
          theme="blue"
          description={
            <p>
              Use the shortcut map T, which folds the halving that always follows 3n + 1 into the odd step. Model each step as a coin flip: multiply by 3/2 or by 1/2. The
              logarithm then performs a random walk with a downward drift. Put real orbits beside simulated walks from the same start.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <WalkVsOrbit />
        </ClientOnly>
        <Formula>
          T(n) = n/2 if n is even, &nbsp; T(n) = (3n + 1)/2 if n is odd
        </Formula>
        <Theorem kind="Heuristic" name="coin-flip model of T" accent="blue">
          If the parities along an orbit behaved like fair coin flips, ln T(n) − ln n would average ½ ln(3/2) + ½ ln(1/2) = ½ ln(3/4) ≈ −0.1438 per step, and an orbit would
          take about (2 / ln(4/3)) · ln n ≈ 6.95 ln n steps of T to reach 1.
        </Theorem>
        <DeepDive title="Why the coins are not quite fair, and why that matters" accentColor="blue">
          <p>
            There is a solid fact underneath the model: over all n modulo 2ᵏ, the first k parities of the orbit take every pattern exactly once, so for a randomly chosen start
            they really are independent fair coin flips (Riho Terras, 1976; C. J. Everett, 1977). See{' '}
            <Link href="/collatz-conjecture/parity-vectors" className={LINK}>
              Parity Vectors
            </Link>
            . The model assumes this keeps holding for the whole orbit of one fixed start, and that is exactly what no one can prove.
          </p>
          <p>
            The model also says that orbits should almost never escape. A walk with drift −0.144 per step can climb for a while, but the chance of climbing for ever is zero.
            Refined versions make predictions about how high orbits climb and how long the longest flights can be, which can be compared with the
            records in{' '}
            <Link href="/collatz-conjecture/hailstone-flights" className={LINK}>
              Hailstone Flights
            </Link>
            . But the same kind of argument applied to 5n + 1 predicts that most orbits grow, and some 5n + 1 orbits really do appear to escape; see{' '}
            <Link href="/collatz-conjecture/other-rules" className={LINK}>
              Other Rules
            </Link>
            . A heuristic tells you what to expect, not what must happen.
          </p>
          <p>
            For random walks with drift, see <ModuleLink href="/probability/random-walks">Probability: Random Walks</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Predicted Stopping Times"
          theme="blue"
          description={
            <p>
              Falling at ½ ln(3/4) per step from ln n down to 0 takes (2 / ln(4/3)) ln n ≈ 6.95 ln n steps of T. Each step of T is one Collatz step when even and two when
              odd, so in Collatz steps the prediction is 1.5 times larger, about 10.43 ln n. Test both against random starts with up to 300 digits.
            </p>
          }
        />
        <ClientOnly minHeight={580}>
          <PredictedStoppingTimes />
        </ClientOnly>
        <DeepDive title="Where the 6.95 comes from" accentColor="blue">
          <p>
            Richard Crandall’s paper “On the 3x + 1 problem” (Mathematics of Computation, 1978) used probabilistic arguments of this kind, and Jeffrey Lagarias’s 1985 survey in
            the American Mathematical Monthly records the conjecture they lead to: that the total stopping time is typically a constant times log n. Lagarias’s 2010 overview,
            in <em>The Ultimate Challenge: The 3x + 1 Problem</em>, gives the constant 2 / log(4/3) ≈ 6.95212 for the map T, the slope of −½ log(3/4) ≈ 0.14384 per step on a
            log scale.
          </p>
          <p>
            The prediction is about typical starts. Individual starts scatter widely around it (the bars in the demo), and the delay records run far above it. Lagarias and Alan
            Weiss (1992), and later Alex Kontorovich and Lagarias (2010), used finer stochastic models to predict that no start needs more than about 41.68 ln n steps of T. A model that
            matches averages, spreads and records is strong evidence, but it describes random numbers, and the conjecture is about every number.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>After 3n + 1, the number of halvings is k for a share 2⁻ᵏ of odd n, with mean 2, so one odd value to the next shrinks by 3/4 on average.</li>
          <li>Under the shortcut map T(n) = n/2 or (3n + 1)/2, treating parities as coin flips makes ln n a random walk with drift ½ ln(3/4) ≈ −0.144 per step.</li>
          <li>The model predicts about 6.95 ln n steps of T, or 10.43 ln n Collatz steps, to reach 1. Random starts with hundreds of digits match it closely.</li>
          <li>The parities of a random start really are fair coins; the model’s gap is assuming that one fixed orbit behaves like a random start for ever.</li>
          <li>The same reasoning predicts growth for 5n + 1, so a heuristic is evidence, not proof.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/collatz-conjecture/almost-all" className={LINK}>
            Almost All
          </Link>{' '}
          for what has been proved along these lines,{' '}
          <Link href="/collatz-conjecture/benford-and-the-statistics-of-orbits" className={LINK}>
            Benford and the Statistics of Orbits
          </Link>{' '}
          for more of the model’s predictions, and <ModuleLink href="/probability/law-of-large-numbers">Probability: The Law of Large Numbers</ModuleLink> for why averages
          settle.
        </p>
      </SummaryCard>
    </CollatzConjecturePageLayout>
  );
}
