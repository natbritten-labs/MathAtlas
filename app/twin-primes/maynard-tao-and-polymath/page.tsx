import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TwinPrimesPageLayout } from '@/components/TwinPrimes/TwinPrimesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { MkOptimiser } from '@/components/TwinPrimes/Maynard/MkOptimiser';
import { BoundRace } from '@/components/TwinPrimes/Maynard/BoundRace';
import { TupleTranslates } from '@/components/TwinPrimes/Maynard/TupleTranslates';

export const metadata: Metadata = {
  title: 'Maynard, Tao and Polymath | Twin Primes | MathAtlas',
  description:
    'Maynard’s multidimensional sieve and the variational problem M_k, solved live; the race from Zhang’s 70 million to Polymath8b’s 246 and the claims of 2026; and the admissible 50-tuple of width 246, checked and slid along the integers.',
};

export default function MaynardTaoPage() {
  return (
    <TwinPrimesPageLayout slug="maynard-tao-and-polymath">
      <PageHeader title="Maynard, Tao and Polymath" theme="purple">
        <p>
          In November 2013, six months after Zhang’s 70 million, James Maynard posted a proof that some gap of at most 600 occurs infinitely often, and
          Terence Tao found the same idea independently. Their sieve was simpler than Zhang’s and needed nothing beyond the Bombieri–Vinogradov theorem.
          It also proved that for every m there are bounded intervals containing m primes infinitely often. Within months the public Polymath8b project
          had brought the bound to <strong>246</strong>, where it has stood in the published literature since 2014.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Maynard’s Variational Problem"
          theme="purple"
          description={
            <p>
              The sieve reduces to one number, M<sub>k</sub>, the best ratio k J(F)/I(F) over functions F on a k-dimensional simplex. Choose k and a degree, and the
              best polynomial F is found live. The bars compare it with Polymath8b’s value and the thresholds 2 and 4.
            </p>
          }
        />
        <MkOptimiser />
        <DeepDive title="From sieve weights to M_k" accentColor="purple">
          <p>
            Fix an admissible k-tuple h₁, …, h<sub>k</sub> and weights w(n) ≥ 0. If Σ w(n)·(number of primes among n + h₁, …, n + h<sub>k</sub>) exceeds Σ w(n) over n
            between N and 2N, some n has at least two primes among its shifts. GPY took w(n) = (Σ λ<sub>d</sub>)², a square of a sum over divisors d of the product
            (n + h₁)⋯(n + h<sub>k</sub>), with λ<sub>d</sub> depending on d only through log(d)/log(N) (see{' '}
            <Link href="/twin-primes/gpy-and-zhang" className="text-module hover:underline">
              GPY and Zhang
            </Link>
            ). Maynard let the weight depend on the divisors d₁, …, d<sub>k</sub> of each n + h<sub>i</sub> separately, through a smooth function F(log d₁/log N, …).
          </p>
          <p>
            With level of distribution θ, the two sums become I(F) and J(F) and the condition reads k J(F)/I(F) &gt; 2/θ. So DHL[k, 2] follows from
            M<sub>k</sub> &gt; 2/θ: M<sub>k</sub> &gt; 4 with Bombieri–Vinogradov, M<sub>k</sub> &gt; 2 with Elliott–Halberstam. GPY’s one-dimensional F could never pass 4, which is why
            they missed bounded gaps by a hair; Maynard showed M<sub>k</sub> ≥ log k − 2 log log k − 2 for large k, so M<sub>k</sub> passes any threshold. That also gives m
            primes in bounded intervals: M<sub>k</sub> &gt; 2m/θ suffices.
          </p>
          <p>
            Maynard proved M₅ &gt; 2 and M₁₀₅ &gt; 4, hence gaps of at most 12 under Elliott–Halberstam and at most H(105) = 600 unconditionally. Polymath8b
            computed M₅₄ &gt; 4.00238, then enlarged the region F may live on to get k = 50, and proved the matching upper bound M<sub>k</sub> ≤ k/(k − 1)·log k.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Race to 246"
          theme="purple"
          description={
            <p>
              Every bound on gaps that occur infinitely often, on a log scale: teal is proved, amber a preprint, rose a claim, grey conditional. Click a
              point to read it, and rebuild Zhang’s tuple of 3,500,000 primes.
            </p>
          }
        />
        <BoundRace />
        <DeepDive title="Polymath8, in public" accentColor="purple">
          <p>
            Polymath8 was proposed by Terence Tao in June 2013 and ran on blogs and a wiki, with dozens of contributors. Its first half, Polymath8a, worked
            through Zhang’s proof, improved every step and reached 4680 in July 2013, published in Algebra &amp; Number Theory in 2014. Andrew Sutherland
            and others maintained the tables of narrow admissible tuples, Engelsma’s values among them, that turned each k into a bound.
          </p>
          <p>
            When Maynard’s paper appeared the project restarted as Polymath8b and reached 246 in April 2014 (Research in the Mathematical Sciences, 2014).
            Maynard had shown 12 under the Elliott–Halberstam conjecture; the same paper proved 6 under its generalised form, and explained why sieve methods alone cannot
            go below 6: the parity problem (see{' '}
            <Link href="/twin-primes/the-parity-problem" className="text-module hover:underline">
              The Parity Problem
            </Link>
            ). In August 2026 Axiom Math reported that AxiomProver had formalised Maynard’s 600 and the 246 bound in Lean, as the library PrimeGapsLib; the one input it takes on trust is the
            Bombieri–Vinogradov theorem, proved in 1965 but not yet in Lean.
          </p>
          <p>
            Then, after twelve years, the number moved: Julia Stadlmann’s preprint of 31 August 2026 gives 240 with an admissible 49-tuple, and within days
            came the claims of 212 by Charton and colleagues at Axiom Math and 186 by OpenAI, each with a Lean deduction that takes analytic estimates and
            numerical certificates as hypotheses. Later preprints claim lower still, down to 176 (Zhao Song and Song Yue, 2 December 2026). On 8 December
            2026 none of these was refereed; see{' '}
            <Link href="/twin-primes/where-it-stands" className="text-module hover:underline">
              Where It Stands
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Tuple of Width 246"
          theme="purple"
          description={
            <p>
              Polymath8b’s 50 numbers from 0 to 246, and the tuples of the 2026 claims. Check each prime’s residue classes, then slide the tuple along and
              count how many of the shifted numbers are prime.
            </p>
          }
        />
        <TupleTranslates />
        <DeepDive title="What DHL[50, 2] says" accentColor="purple">
          <p>
            DHL[k, 2] says that every admissible k-tuple has infinitely many translates n + h₁, …, n + h<sub>k</sub> containing at least two primes. It does not say
            which two. For the width-246 tuple, the two primes differ by one of the differences h<sub>j</sub> − h<sub>i</sub>, all at most 246, so some even number up to 246
            is a gap between primes infinitely often, and so is some gap between consecutive primes. Which difference it is, nobody knows: it could be
            2, which would be the twin prime conjecture, or any other.
          </p>
          <p>
            The histogram shows what the conjecture predicts and the theorem cannot yet reach: translates with many primes keep turning up, and the
            Hardy–Littlewood k-tuple conjecture says the whole tuple is prime for infinitely many n. That needs all fifty numbers prime at once, far beyond
            two (see{' '}
            <Link href="/twin-primes/admissible-tuples" className="text-module hover:underline">
              Admissible Tuples
            </Link>
            ).
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Maynard and Tao (2013) let the sieve weight depend on each shift separately; the whole method then hangs on one number, M<sub>k</sub>.</li>
          <li>M<sub>k</sub> &gt; 4 gives two primes in every admissible k-tuple infinitely often; M₁₀₅ &gt; 4 gave 600, and Polymath8b’s refinements gave 246 (2014).</li>
          <li>Under Elliott–Halberstam the bound is 12, and under its generalised form 6; sieves alone cannot go below 6.</li>
          <li>In 2026 Stadlmann posted 240, Axiom Math and OpenAI claimed 212 and 186, and Song and Yue claimed 176; none was refereed by 8 December 2026.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/twin-primes/gpy-and-zhang" className="text-module hover:underline">
            GPY and Zhang
          </Link>{' '}
          for the weights Maynard generalised,{' '}
          <Link href="/twin-primes/admissible-tuples" className="text-module hover:underline">
            Admissible Tuples
          </Link>{' '}
          for narrow tuples, and{' '}
          <Link href="/twin-primes/where-it-stands" className="text-module hover:underline">
            Where It Stands
          </Link>{' '}
          for the 2026 claims.
        </p>
      </SummaryCard>
    </TwinPrimesPageLayout>
  );
}
