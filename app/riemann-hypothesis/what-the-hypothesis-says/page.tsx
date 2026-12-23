import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { RiemannPageLayout } from '@/components/Riemann/RiemannPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { MoveAZero } from '@/components/Riemann/Hypothesis/MoveAZero';
import { ThePrecisePromise } from '@/components/Riemann/Hypothesis/ThePrecisePromise';
import { WhatWouldFollow } from '@/components/Riemann/Hypothesis/WhatWouldFollow';

export const metadata: Metadata = {
  title: 'What the Hypothesis Says | Riemann Hypothesis | MathAtlas',
  description:
    'The Riemann hypothesis, proved in November 2026, as a precise promise about primes. Drag a zero of the zeta function off the critical line and watch the count of primes go wrong, test the error bounds that are now theorems against primes your browser sieves, and compute two consequences.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function WhatTheHypothesisSaysPage() {
  return (
    <RiemannPageLayout slug="what-the-hypothesis-says">
      <PageHeader title="What the Hypothesis Says" theme="fuchsia">
        <p>
          Each zero of the zeta function contributes a wave to the count of primes, and the real part of the zero sets
          how loud that wave is. The Riemann hypothesis says every wave is exactly as quiet as the symmetry of ζ
          allows. This lesson turns that into a precise promise about primes, and lets you see what breaking it would have
          meant.
        </p>
        <p>
          The hypothesis was proved in November 2026, 167 years after Riemann stated it, by a machine-checked
          proof. So the promise is kept: the bounds in this lesson that used to begin “if the Riemann hypothesis
          holds” are now theorems. See also:{' '}
          <Link href="/riemann-hypothesis/the-state-of-play" className={LINK}>
            What Is Actually Known
          </Link>
          .
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Move a Zero"
          theme="fuchsia"
          description={
            <p>
              One zero has been pulled off the critical line. Drag it further, pick a different zero, then press “Put
              it back on the line” and compare the three charts on the right.
            </p>
          }
        />
        <MoveAZero />
        <DeepDive title="Why One Zero Off the Line Is Enough" accentColor="fuchsia">
          <p>
            In von Mangoldt’s explicit formula a pair of zeros ρ = β ± iγ contributes
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            −2 x<sup>β</sup> cos(γ ln x − arg ρ) / |ρ|
          </p>
          <p>
            to ψ(x) − x. The exponent of x is the real part of the zero and nothing else. Write Θ for the least upper
            bound of the real parts of all the zeros. Then ψ(x) − x = O(x<sup>Θ</sup> ln² x), and the error is not O(x
            <sup>Θ − ε</sup>) for any ε &gt; 0: the loudest waves cannot cancel one another for ever. So one zero with
            β &gt; ½ would make the error in the prime number theorem larger than √x by a power of x, for arbitrarily
            large x. And the functional equation pairs a zero at β + iγ with one at 1 − β + iγ, so Θ can never be
            less than ½. The Riemann hypothesis is the statement that Θ = ½, and since November 2026 it is a theorem. See also:{' '}
            <Link href="/riemann-hypothesis/the-mirror" className={LINK}>
              The Mirror at One Half
            </Link>{' '}
            for the symmetry, and{' '}
            <Link href="/riemann-hypothesis/primes-from-zeros" className={LINK}>
              Primes from Zeros
            </Link>{' '}
            for the formula.
          </p>
          <p>
            The demo is a what-if: it shows what the theorem rules out. It takes the true zeros, removes one pair, and puts in the four zeros that a zero
            off the line would bring with it; no function with those zeros is being claimed to exist. The count of
            primes is carried through Riemann’s formula for π(x), where the term x<sup>ρ</sup>/ρ becomes li(x
            <sup>ρ</sup>).
          </p>
          <p>
            Notice the 1/|ρ| in the amplitude. Move the twentieth zero instead of the first and the damage arrives
            later: a high zero is quiet at small x whatever its real part. This is why counting primes could never have settled
            the question. Before the proof, every zero up to height 3 × 10<sup>12</sup> had been checked to lie on the
            line (Platt and Trudgian, 2021), so a zero off the line, had there been one, would have had γ larger than
            that. With real part 0.6, say,
            and height 10<sup>13</sup>, its wave would have size 2x<sup>0.6</sup>/10<sup>13</sup>, which does not
            reach the √x of the ordinary error until x is around 10<sup>130</sup>. No table of primes will ever go
            that far.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Precise Promise"
          theme="fuchsia"
          description={
            <p>
              Watch the true error in counting primes stay under the bound the hypothesis guarantees, and switch
              to ψ. Then slide x up to 10<sup>1000</sup> in the lower chart and compare the bounds proved before 2026
              with the one the hypothesis gives.
            </p>
          }
        />
        <ThePrecisePromise />
        <DeepDive title="Three Ways to Say the Same Thing" accentColor="fuchsia">
          <p>
            These three statements are equivalent, each one true exactly when the others are. Since November 2026 all
            three are theorems:
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            every zero in the strip has real part ½ &nbsp;⟺&nbsp; ψ(x) = x + O(√x ln² x) &nbsp;⟺&nbsp; π(x) = li(x) +
            O(√x ln x)
          </p>
          <p>
            The last is Helge von Koch’s theorem of 1901. It turns a statement about a function of a complex variable
            into one about whole numbers, with no complex numbers in sight. Lowell Schoenfeld made the constants
            explicit in 1976: he showed that the hypothesis gives |π(x) − li(x)| &lt; √x ln x / 8π for all x ≥ 2657
            and |ψ(x) − x| &lt; √x ln² x / 8π for all x ≥ 73.2. For fifty years those were conditional theorems; since
            November 2026 they are theorems outright. A single x that broke either inequality would have disproved
            the hypothesis. The scan above finds none, as it must, though a scan was only ever evidence and not
            proof.
          </p>
          <p>
            The square root cannot be improved. Littlewood proved in 1914, with no hypothesis, that π(x) − li(x) is
            infinitely often larger than a constant times √x ln ln ln x / ln x, and infinitely often smaller than
            minus that. So what the theorem says is that the error is about √x, give or take logarithms: as small as an error
            built from waves of size √x could possibly be.
          </p>
          <p>
            What had been proved before 2026 was far weaker. De la Vallée Poussin’s zero-free region (1899) gives an error of
            the form x exp(−c √ln x), and the wider region of Vinogradov and Korobov (1958) gives x exp(−c (ln x)
            <sup>3/5</sup> (ln ln x)<sup>−1/5</sup>). The second is smaller for very large x, but with the constants
            that have been made explicit so far the first is smaller across the whole of the chart. Both are larger
            than x<sup>1 − ε</sup> for every ε &gt; 0. The demo uses the explicit versions of Fiori, Kadiri and
            Swidinsky (2023) and of Johnston and Yang (2023).
          </p>
          <p>
            The hypothesis also controls the size of ζ itself. It implies the Lindelöf hypothesis, that |ζ(½ + it)|
            grows more slowly than any power of t, which is a weaker statement, was likewise unproved before 2026
            and is now a theorem with it. See also:{' '}
            <Link href="/number-theory/prime-distribution" className={LINK}>
              Prime Distribution
            </Link>{' '}
            in Number Theory.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What Follows"
          theme="fuchsia"
          description={
            <p>
              Let the sieve find the record gaps between primes and compare them with three curves. Then switch to
              “Testing primality” and see how small a witness each composite number needs.
            </p>
          }
        />
        <WhatWouldFollow />
        <DeepDive title="Theorems That Began “Assume the Hypothesis”" accentColor="fuchsia">
          <p>
            Hundreds of published theorems were written conditional on the Riemann hypothesis or on its
            generalisation. Those that need only the hypothesis for ζ, such as Schoenfeld’s bounds and Cramér’s
            bound on gaps, became theorems in November 2026. For the others it depends on which
            generalisation they need. The generalised Riemann hypothesis makes the same claim, real part ½ for every zero in the critical strip,
            about each Dirichlet L-function: the relatives of ζ that sort the primes by their remainders on division
            by a fixed number. Miller’s and Bach’s results on primality testing need it because the question “does a
            small witness exist?” is a question about how evenly residues are spread, and that is governed by the
            zeros of those L-functions. The Lean library of November 2026 proves the hypothesis for every Dirichlet
            L-function too, so these results are now theorems as well. (The joint statement of the Lean FRO and the
            Mathlib Initiative names only ζ; the independent re-checks cover both.) Results that need the hypothesis for
            Dedekind zeta functions, such as Hooley’s on primitive roots, rest on Lean proofs of December 2026. Those
            that need it for automorphic L-functions in general are still conditional. See also:{' '}
            <Link href="/riemann-hypothesis/the-family" className={LINK}>
              A Family of Zeta Functions
            </Link>
            .
          </p>
          <p>
            A conditional theorem was never a second-class theorem. It shows what a hypothesis is for: which facts
            about primes are, underneath, facts about zeros. It also marks out a target. The ternary Goldbach problem
            was first reached conditionally, by Hardy and Littlewood in 1923, for all large odd numbers; Vinogradov
            removed the hypothesis in 1937, and Harald Helfgott completed the proof for every odd number above 5 in
            2013. Primality testing went the same way: Miller’s deterministic test of 1976 depended on the generalised
            hypothesis, and Agrawal, Kayal and Saxena found an unconditional one in 2002 by a different route, 24 years
            before Miller’s assumption was proved.
          </p>
          <p>
            The gaps tell a more sobering story. The hypothesis gives gaps of size at most about √p ln p, which is
            now a theorem, and the records in the demo sit near ln² p, as Cramér conjectured in 1936 from a random
            model of the primes. That conjecture is still open. The Riemann hypothesis says everything there is to
            say about the real parts of the zeros, and even as a theorem it does not tell us how far apart
            consecutive primes can be. See also:{' '}
            <Link href="/p-versus-np/randomness" className={LINK}>
              Does Randomness Help?
            </Link>{' '}
            in P versus NP, for what it means to replace a randomised algorithm by a deterministic one.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>
            A zero with real part β gives a wave of size x<sup>β</sup>; the Riemann hypothesis, proved in November
            2026, says β = ½ for every zero, the smallest value the symmetry of ζ permits.
          </li>
          <li>
            It is equivalent to a statement about whole numbers, now a theorem as well: π(x) = li(x) + O(√x ln x)
            (von Koch, 1901), with Schoenfeld’s explicit constant 1/8π for x ≥ 2657.
          </li>
          <li>
            What had been proved before 2026 was far weaker: no one could show the error is O(x<sup>0.999</sup>), and
            computing primes could never have decided the matter.
          </li>
          <li>
            Theorems that were conditional on it, such as Cramér’s bound on prime gaps, are now theorems outright.
            So are those that needed it for Dirichlet L-functions, such as Miller’s deterministic primality test. Those
            that need it for every automorphic L-function remain conditional.
          </li>
        </ul>
      </SummaryCard>
    </RiemannPageLayout>
  );
}
