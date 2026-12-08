import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TwinPrimesPageLayout } from '@/components/TwinPrimes/TwinPrimesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { BrunPartialSums } from '@/components/TwinPrimes/Brun/BrunPartialSums';
import { DivergeConverge } from '@/components/TwinPrimes/Brun/DivergeConverge';
import { PentiumBug } from '@/components/TwinPrimes/Brun/PentiumBug';

export const metadata: Metadata = {
  title: 'Brun’s Constant | Twin Primes | MathAtlas',
  description:
    'Viggo Brun proved in 1919 that the reciprocals of the twin primes add up to a finite number, B₂ ≈ 1.90216. Sum them live to 10⁸, extrapolate, compare with the sum over all primes, and meet the 1994 computation that found the Pentium FDIV bug.',
};

export default function BrunsConstantPage() {
  return (
    <TwinPrimesPageLayout slug="bruns-constant">
      <PageHeader title="Brun’s Constant" theme="purple">
        <p>
          Add up the reciprocals of the twin primes: (1/3 + 1/5) + (1/5 + 1/7) + (1/11 + 1/13) + (1/17 + 1/19) + … The sum of 1/p over all primes grows
          without bound, but in 1919 the Norwegian mathematician Viggo Brun proved that this one converges. Its value, <strong>Brun’s constant</strong>{' '}
          B₂, is about 1.90216, and every digit of it has been hard won.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Sum the Twins"
          theme="purple"
          description={
            <p>
              The purple curve is the partial sum B(x), summed live to 10⁸. The amber dashes add an estimate of everything beyond x. The orange line is the
              2002 estimate of B₂, and the orange dot the published partial sum to 10¹⁶.
            </p>
          }
        />
        <BrunPartialSums />
        <DeepDive title="Extrapolating a sum you cannot finish" accentColor="purple">
          <p>
            The partial sums converge very slowly: B(10⁸) = 1.7588 and B(10¹⁶) = 1.8305, both far from 1.902. To estimate the rest, assume the
            Hardy–Littlewood density 2C₂/(log t)² for the pairs beyond x. Each pair near t contributes about 2/t, so the tail is
          </p>
          <p className="text-center font-mono">∫ₓ^∞ (2/t) · 2C₂/(log t)² dt = 4C₂ / log x,</p>
          <p>
            and B*(x) = B(x) + 4C₂/log x is the estimate Richard Brent used in 1976, and Thomas Nicely and Pascal Sebah after him. It is only as good as the
            conjecture behind it: B₂ ≈ 1.902160583104 (Sebah and Demichel, 2002, from the twins below 10¹⁶) is an extrapolation, not a proved
            decimal. What is proved is much weaker: B₂ &lt; 2.347 (Crandall and Pomerance).
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Diverging and Converging"
          theme="purple"
          description={
            <p>
              Sum 1/p over every prime, in blue, and over the twins, in purple, and plot both against log log x. The blue line climbs forever; the
              purple one levels off.
            </p>
          }
        />
        <DivergeConverge />
        <DeepDive title="Why Brun’s theorem is a theorem about sieves" accentColor="purple">
          <p>
            Euler’s proof that Σ 1/p diverges gave a new proof that there are infinitely many primes. If the twin reciprocals diverged too, the twin prime
            conjecture would follow. Brun showed they converge, which settles nothing about infinitude but says twins are rare: π₂(x) is at most a
            constant times x (log log x)²/(log x)², and that is small enough for Σ 1/p over twins to converge.
          </p>
          <p>
            Brun got that bound from a new kind of sieve. His first paper on twin primes appeared in 1915, and the convergence proof in 1919 (“La série 1/5 +
            1/7 + 1/11 + 1/13 + … est convergente ou finie”, Bulletin des Sciences Mathématiques 43). The method, truncating inclusion–exclusion so the
            errors stay under control, is the subject of{' '}
            <Link href="/twin-primes/sieving-for-twins" className="text-module hover:underline">
              Sieving for Twins
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Pentium Bug"
          theme="purple"
          description={
            <p>
              In 1994 Thomas Nicely, at Lynchburg College in Virginia, was summing twin reciprocals on a new Pentium when two independent methods
              disagreed. Divide as a flawed Pentium did, and test the twin pair where the trouble showed.
            </p>
          }
        />
        <PentiumBug />
        <DeepDive title="How a sum of reciprocals caught a chip" accentColor="purple">
          <p>
            Nicely computed his sums by two independent methods and compared them, so that an error anywhere would show. When they parted company he traced the difference to the pair 824,633,702,441
            and 824,633,702,443: the chip’s reciprocals of those numbers were wrong. After ruling out his software and other hardware, he wrote to Intel
            and then to colleagues on 30 October 1994.
          </p>
          <p>
            The cause was five missing entries in a lookup table used by the Pentium’s division algorithm. Most divisions were unaffected, which is why it
            had gone unnoticed in ordinary use, but the public argument over Intel’s response ended with a replacement offer in December 1994 and a $475
            million charge in January 1995. Nicely went on to sum the twins as far as 2 × 10¹⁶.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Brun proved in 1919 that Σ (1/p + 1/(p + 2)) over twin pairs converges; its value is Brun’s constant B₂ ≈ 1.90216.</li>
          <li>The partial sums crawl: B(10⁸) ≈ 1.7588, B(10¹⁶) ≈ 1.8305. Estimates add the heuristic tail 4C₂/log x.</li>
          <li>Convergence does not decide whether there are infinitely many twins; it shows that they are much rarer than primes.</li>
          <li>Thomas Nicely found the Pentium FDIV bug in 1994 because he computed the sum two ways and they disagreed.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/twin-primes/counting-twins" className="text-module hover:underline">
            Counting Twins
          </Link>{' '}
          for the density behind the extrapolation,{' '}
          <Link href="/twin-primes/sieving-for-twins" className="text-module hover:underline">
            Sieving for Twins
          </Link>{' '}
          for Brun’s method, and{' '}
          <Link href="/number-theory/prime-distribution" className="text-module hover:underline">
            Prime Distribution
          </Link>{' '}
          in Number Theory for the sum of 1/p over all primes.
        </p>
      </SummaryCard>
    </TwinPrimesPageLayout>
  );
}
