import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TwinPrimesPageLayout } from '@/components/TwinPrimes/TwinPrimesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TwinPolyCounter } from '@/components/TwinPrimes/FunctionField/TwinPolyCounter';
import { LocalFactors } from '@/components/TwinPrimes/FunctionField/LocalFactors';
import { PrimePolynomials } from '@/components/TwinPrimes/FunctionField/PrimePolynomials';

export const metadata: Metadata = {
  title: 'Twins in Other Worlds | Twin Primes | MathAtlas',
  description:
    'Twin primes among polynomials over a finite field, where Sawin and Shusterman proved the twin prime conjecture for large fields. Count twin irreducible polynomials live over F₃, F₅ and F₇, build the polynomial twin constant, and see the prime polynomial theorem.',
};

export default function TwinsInOtherWorldsPage() {
  return (
    <TwinPrimesPageLayout slug="twins-in-other-worlds">
      <PageHeader title="Twins in Other Worlds" theme="purple">
        <p>
          The integers are not the only place with primes. In the ring of polynomials over a finite field F<sub>q</sub>, the primes are the monic irreducible
          polynomials, and a twin pair is f and f + 1 both irreducible. Many problems about integer primes have polynomial versions that are easier, and
          this is one: in 2018 Will Sawin and Mark Shusterman proved the twin prime conjecture over F<sub>q</sub>[T], in its precise Hardy–Littlewood form, for
          every field size q above an explicit bound. The integer problem is still open.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Twin Polynomials, Counted"
          theme="purple"
          description={
            <p>
              Choose a field with 3, 5 or 7 elements and a degree. Every irreducible polynomial is sieved out live, and each purple bar counts the f with
              f + a also irreducible, for one shift a. The amber line is the prediction.
            </p>
          }
        />
        <TwinPolyCounter />
        <DeepDive title="The dictionary" accentColor="purple">
          <p>
            Over a finite field with q elements (q prime here), polynomials behave like integers: they can be divided with remainder, they factor uniquely
            into irreducibles, and the role of the size of n is played by |f| = q<sup>deg f</sup>, the number of residues mod f. A monic polynomial of degree n is
            like an integer of size qⁿ, and an irreducible one like a prime. Since there are exactly qⁿ monic polynomials of degree n and about qⁿ/n of
            them are irreducible, “log x” becomes n.
          </p>
          <p>
            The twin prime conjecture then asks for infinitely many f with f and f + h both irreducible, for a fixed nonzero h, and its Hardy–Littlewood
            form predicts about S<sub>q</sub>(h)·qⁿ/n² of degree n. With h a constant every shift should behave alike, and the bars show that they do. Since F<sub>q</sub>{' '}
            has q − 1 nonzero constants there are q − 1 different “gaps of 1”.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Polynomial Twin Constant"
          theme="purple"
          description={
            <p>
              S<sub>q</sub> is built the way C₂ is: one local factor per prime, here grouped by degree. Choose q and watch the partial products settle; q = 2 shows
              what happens when a small prime blocks every pair.
            </p>
          }
        />
        <LocalFactors />
        <DeepDive title="Local factors, again" accentColor="purple">
          <p>
            For an integer prime p the chance that p divides neither n nor n + 2 is 1 − 2/p, against (1 − 1/p)² if the two events were independent; the
            ratio, multiplied over odd p, is C₂ (see{' '}
            <Link href="/twin-primes/the-twin-prime-constant" className="text-module hover:underline">
              The Twin Prime Constant
            </Link>
            ). For a polynomial prime P the same ratio is (1 − 2/|P|)/(1 − 1/|P|)², and there are about q<sup>d</sup>/d primes of degree d, so the product converges
            quickly. The factor 2 in Hardy and Littlewood’s 2C₂ comes from the prime 2, which never divides an odd n or n + 2; over F<sub>q</sub> with q odd no prime
            is special in this way, and S<sub>q</sub> has no extra factor.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Where the Theorem Applies"
          theme="purple"
          description={
            <p>
              The prime polynomial theorem, n·I(n)/qⁿ → 1 for four fields, and the size a field must have for Sawin and Shusterman’s theorem: slide the
              characteristic p.
            </p>
          }
        />
        <PrimePolynomials />
        <DeepDive title="What Sawin and Shusterman proved" accentColor="purple">
          <p>
            Will Sawin and Mark Shusterman posted “On the Chowla and twin primes conjectures over F<sub>q</sub>[T]” in August 2018 (arXiv 1808.04001, revised
            September 2019); it appeared in Annals of Mathematics 196 (2022), 457–506. Their Theorem 1.1: if p is an odd prime and q is a power of p with
            q &gt; 685090·p², then for every nonzero h, the number of monic f of degree n with f and f + h both irreducible is asymptotic to
            S<sub>q</sub>(h)·qⁿ/n² as n → ∞, with a power saving in the error. Examples they give are the fields with 3¹⁵, 5¹¹, 7⁹ and 11⁸ elements.
          </p>
          <p>
            The key is a level of distribution beyond 1/2 for irreducible polynomials in arithmetic progressions, exactly what is missing over the integers
            (see{' '}
            <Link href="/twin-primes/gpy-and-zhang" className="text-module hover:underline">
              GPY and Zhang
            </Link>
            ), together with cancellation in sums of the Möbius function, the kind of information a sieve alone cannot supply. In characteristic p, the
            Möbius function of r + s<sup>p</sup> behaves like a Dirichlet character in s, a special structure the integers lack, and that is what makes both possible. Earlier, in 2015, Castillo, Hall, Lemke Oliver, Pollack
            and Thompson had adapted Maynard’s method to prove bounded gaps over F<sub>q</sub>[T].
          </p>
          <p>
            The result is a theorem for fixed large q as the degree grows. For small fields such as F₃, the conjecture is open, and the counts in the first
            demo are evidence, as they are for the integers.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>In F<sub>q</sub>[T] the primes are the monic irreducible polynomials; Gauss’s formula counts them exactly, about qⁿ/n of degree n.</li>
          <li>Twin pairs f, f + h are predicted to number about S<sub>q</sub>(h)·qⁿ/n², with S<sub>q</sub> built from local factors as C₂ is.</li>
          <li>Sawin and Shusterman (2018; Annals 2022) proved this for q a power of an odd prime p with q &gt; 685090·p².</li>
          <li>Over F₂ the local factor at T kills all twins with h = 1; over small odd fields the counts match the prediction but nothing is proved.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/twin-primes/the-parity-problem" className="text-module hover:underline">
            The Parity Problem
          </Link>{' '}
          for the obstacle the polynomial proof gets around,{' '}
          <Link href="/twin-primes/the-twin-prime-constant" className="text-module hover:underline">
            The Twin Prime Constant
          </Link>{' '}
          for C₂, and{' '}
          <Link href="/p-adic-numbers" className="text-module hover:underline">
            p-adic Numbers
          </Link>{' '}
          for another number system built one prime at a time.
        </p>
      </SummaryCard>
    </TwinPrimesPageLayout>
  );
}
