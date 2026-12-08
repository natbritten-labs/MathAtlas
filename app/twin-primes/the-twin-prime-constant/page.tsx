import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TwinPrimesPageLayout } from '@/components/TwinPrimes/TwinPrimesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ProductConvergence } from '@/components/TwinPrimes/Constant/ProductConvergence';
import { LocalFactors } from '@/components/TwinPrimes/Constant/LocalFactors';
import { MonteCarloCheck } from '@/components/TwinPrimes/Constant/MonteCarloCheck';

export const metadata: Metadata = {
  title: 'The Twin Prime Constant | Twin Primes | MathAtlas',
  description:
    'The twin prime constant C₂ = ∏(1 − 1/(p − 1)²) ≈ 0.6601618. Watch the product converge over the primes up to ten million, see the local factor each prime contributes, and check 2C₂ ≈ 1.32 with random numbers.',
};

export default function TwinPrimeConstantPage() {
  return (
    <TwinPrimesPageLayout slug="the-twin-prime-constant">
      <PageHeader title="The Twin Prime Constant" theme="purple">
        <p>
          The Hardy–Littlewood prediction for twin primes carries a constant, C₂ = ∏ (1 − 1/(p − 1)²) over the odd primes p, which equals 0.6601618158…
          It measures how much better twins do than a naive guess that treats “n is prime” and “n + 2 is prime” as independent. Each prime contributes
          one factor, and each factor is a fact about remainders that you can check by hand.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="One Prime at a Time"
          theme="purple"
          description={
            <p>
              Pick a prime and look at the classes n mod p. In the purple classes, p divides neither n nor n + 2. The table multiplies the local factors
              together.
            </p>
          }
        />
        <LocalFactors />
        <DeepDive title="The heuristic, prime by prime" accentColor="purple">
          <p>
            A number n is prime when no prime up to √n divides it. For a random n, the chance that a given prime p does not divide n is 1 − 1/p. For the
            pair n and n + 2 to escape p, n must avoid two classes mod p, 0 and −2, so the chance is 1 − 2/p when p is odd. For p = 2 it is 1/2: the two
            classes coincide. If the events were independent the chance would be (1 − 1/p)². The ratio is the local factor:
          </p>
          <p className="text-center font-mono">2 at p = 2, and (1 − 2/p)/(1 − 1/p)² = 1 − 1/(p − 1)² at odd p.</p>
          <p>
            Multiplying over all primes gives 2C₂, and multiplying the naive density 1/(log n)² by it gives the Hardy–Littlewood density for twins. The
            argument is a heuristic: the events for different primes are not independent either, and making the bookkeeping honest is exactly what
            sieve theory tries to do, with partial success (see{' '}
            <Link href="/twin-primes/sieving-for-twins" className="text-module hover:underline">
              Sieving for Twins
            </Link>
            ).
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Product Converges"
          theme="purple"
          description={
            <p>
              Multiply the factors over every odd prime up to P, as far as ten million. The purple curve falls towards the teal line at C₂. Switch to the
              error to see how slowly.
            </p>
          }
        />
        <ProductConvergence />
        <DeepDive title="Computing C₂ to many digits" accentColor="purple">
          <p>
            The tail of the product after the primes up to P takes off about C₂ Σ<sub>p &gt; P</sub> 1/p², which is roughly C₂/(P log P). So the product over
            primes up to ten million is right to about eight decimals and no better. To go further, take logarithms. Since log(1 − 1/(p − 1)²) = log(1 − 2/p) − 2 log(1 − 1/p), expanding both gives
            log C₂ = −Σ<sub>k ≥ 2</sub> (2ᵏ − 2)/k · P*(k), where P*(k) = Σ<sub>p ≥ 3</sub> 1/pᵏ is the prime zeta function without its first term. The series
            converges geometrically, and faster still if the first few primes are handled by hand. That is how John Wrench computed
            C₂ to 42 decimal places in 1961 (Mathematics of Computation 15).
          </p>
          <p>
            C₂ turns up beyond twins. The same constant, with extra factors for the primes dividing h, governs pairs p, p + h for every even h: the
            factor (p − 1)/(p − 2) for each odd prime p dividing h is why gaps of 6 beat gaps of 2 in{' '}
            <Link href="/twin-primes/pairs-of-primes" className="text-module hover:underline">
              Pairs of Primes
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Check It with Random Numbers"
          theme="purple"
          description={
            <p>
              Throw random numbers near 10ᵏ and test n and n + 2 for primality. Divide the twin pairs found by the number expected if the two were
              independent. The purple line should settle on 2C₂, not on 1.
            </p>
          }
        />
        <MonteCarloCheck />
        <DeepDive title="What the experiment shows, and what it does not" accentColor="purple">
          <p>
            The ratio settles near 1.32 at every size you try, from a thousand to 10¹⁵. That confirms the local factors: the correlations between n and
            n + 2 really are the ones the residue classes predict, and there is no extra correlation hiding at large primes. It also shows that the
            primality of numbers near X behaves, for this purpose, like 1/log X with a few arithmetic corrections.
          </p>
          <p>
            It proves nothing. Random sampling near X tests the density near X, and any finite amount of evidence is consistent with the twins stopping
            at some huge size. The same kind of reasoning predicts how often every pattern of primes should occur, and it is the subject of{' '}
            <Link href="/twin-primes/admissible-tuples" className="text-module hover:underline">
              Admissible Tuples
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>C₂ = ∏<sub>p ≥ 3</sub> (1 − 1/(p − 1)²) = 0.6601618158…, the twin prime constant.</li>
          <li>Each prime p contributes a local factor: the chance that p divides neither n nor n + 2, divided by the chance if the events were independent.</li>
          <li>The prime 2 contributes a factor of 2, because n and n + 2 are odd together: that is the 2 in 2C₂.</li>
          <li>The partial products gain about one digit per tenfold increase in P; random sampling confirms the ratio 2C₂ ≈ 1.32 at every scale.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/twin-primes/counting-twins" className="text-module hover:underline">
            Counting Twins
          </Link>{' '}
          for the prediction this constant goes into,{' '}
          <Link href="/twin-primes/twins-in-other-worlds" className="text-module hover:underline">
            Twins in Other Worlds
          </Link>{' '}
          for the same product over irreducible polynomials, and{' '}
          <Link href="/p-adic-numbers" className="text-module hover:underline">
            p-adic Numbers
          </Link>{' '}
          for looking at numbers one prime at a time.
        </p>
      </SummaryCard>
    </TwinPrimesPageLayout>
  );
}
