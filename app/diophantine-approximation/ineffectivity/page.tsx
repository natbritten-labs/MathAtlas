import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { DiophantineApproximationPageLayout } from '@/components/DiophantineApproximation/DiophantineApproximationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { ExceptionHunt } from '@/components/DiophantineApproximation/Ineffective/ExceptionHunt';
import { TwoSolutions } from '@/components/DiophantineApproximation/Ineffective/TwoSolutions';
import { Certificates } from '@/components/DiophantineApproximation/Ineffective/Certificates';

export const metadata: Metadata = {
  title: 'Ineffectivity | Diophantine Approximation | MathAtlas',
  description:
    'Roth’s theorem bounds how many exceptional fractions there are but not how large they can be. Hunt for the exceptions of ∛2 out to 10⁴⁰⁰, see why the proof’s argument from two solutions cannot locate the last one, and compare with the explicit measures of Liouville, Baker, Bennett and Voutier.',
};

export default function IneffectivityPage() {
  return (
    <DiophantineApproximationPageLayout slug="ineffectivity">
      <PageHeader title="Ineffectivity" theme="teal">
        <p>
          Roth’s theorem (1955) says that for an algebraic number α and any δ &gt; 0, only finitely many fractions satisfy |α − p/q| &lt; q<sup>−2−δ</sup>. It is one of the
          great theorems of the twentieth century, and it has a strange flaw. Its proof shows the exceptions are finite in number, and even bounds how many there
          are, but gives no way to find the largest one. A theorem with that flaw is called ineffective. A result is effective when its bounds can, in principle,
          be computed.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Hunting for Exceptions"
          theme="teal"
          description={
            <p>
              Every fraction whose exponent beats 2 + δ, out to a horizon you choose, for four algebraic numbers computed to a thousand certified digits. Push the
              horizon to 10⁴⁰⁰ and watch the count stop growing.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <ExceptionHunt />
        </ClientOnly>
        <DeepDive title="Counting without locating" accentColor="teal">
          <p>
            Harold Davenport and Klaus Roth showed in 1955 that Roth’s argument gives an explicit bound on the number of exceptions, depending on δ and on the degree
            and height of α. Enrico Bombieri and Alf van der Poorten sharpened the count in 1988, and Jan-Hendrik Evertse (1996, and in the form used in the demo,
            arXiv:1008.2268) showed that the “large” exceptions, those with max(|p|, q) beyond the height of α, number at most
            2²⁵·δ⁻³·log(2d)·log(δ⁻¹·log(2d)) for α of degree d: a bound that does not depend on α at all.
          </p>
          <p>
            None of this says where the exceptions are. The bound counts solutions; it does not bound their size. You could search to 10⁴⁰⁰, find a dozen, and still
            not know whether a thirteenth is waiting at 10<sup>10⁶</sup>. The search in the demo is complete up to its horizon, because beyond 2<sup>1/δ</sup> only convergents can
            qualify; what it cannot do is stop.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Argument from Two Solutions"
          theme="teal"
          description={
            <p>
              Why can the proof count but not locate? It starts by assuming a solution q₁ beyond a threshold and uses it to rule out any much larger q₂. Move the
              hypothetical q₁ and see what the argument gives.
            </p>
          }
        />
        <ClientOnly minHeight={460}>
          <TwoSolutions />
        </ClientOnly>
        <DeepDive title="Inside Roth’s proof" accentColor="teal">
          <p>
            The proof, like Thue’s and Siegel’s before it, argues by contradiction from several very good approximations at once. Given solutions p₁/q₁, …, pₘ/qₘ
            with each qᵢ enormously larger than the one before, it builds a polynomial P(x₁, …, xₘ) with integer coefficients that vanishes to high order at
            (α, …, α). Because each pᵢ/qᵢ is so close to α, P must also nearly vanish at (p₁/q₁, …, pₘ/qₘ), but P takes rational values there with denominator at most
            q₁<sup>r₁</sup>···qₘ<sup>rₘ</sup>, so it cannot be small without being exactly zero. Roth’s lemma, the hard step, shows that P cannot vanish to high order at that rational
            point. The contradiction rules out the configuration.
          </p>
          <p>
            Everything depends on the first solution being large enough to start the construction, and the bound produced for the others is in terms of q₁. The gap
            principle, which says consecutive solutions satisfy q₂ &gt; q₁<sup>1+δ</sup>/2, then limits how many fit in each window, which is where the count comes from. If
            no solution beyond the threshold exists, every solution lies below it; if one does, nothing locates it. Telling the two cases apart would need a search
            to infinity.
          </p>
          <p>
            The same pattern makes Thue’s theorem (1909), Siegel’s (1921), Ridout’s (1957) and Schmidt’s subspace theorem (1972) ineffective; see{' '}
            <Link href="/diophantine-approximation/thue-siegel-roth" className="text-module hover:underline">
              Thue, Siegel and Roth
            </Link>{' '}
            and{' '}
            <Link href="/diophantine-approximation/the-subspace-theorem" className="text-module hover:underline">
              The Subspace Theorem
            </Link>
            . Siegel’s 1935 lower bound for class numbers is ineffective for a different reason, an assumed exceptional zero of an L-function, which is why the class
            number one problem needed Baker: see{' '}
            <Link href="/diophantine-approximation/linear-forms-in-logarithms" className="text-module hover:underline">
              Linear Forms in Logarithms
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Effective Certificates"
          theme="teal"
          description={
            <p>
              An explicit measure |∛2 − p/q| &gt; c·q<sup>−κ</sup> holds for every q and caps the exponent any fraction can reach. Compare five of them with Roth’s line, which
              is lower but certifies nothing.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <Certificates />
        </ClientOnly>
        <DeepDive title="Effective results, and how they are made" accentColor="teal">
          <p>
            Liouville’s inequality (1844) is effective: the constant comes straight from the minimal polynomial. Its exponent is the degree d, which is too weak for
            most applications. Effective improvements for all algebraic numbers came from Alan Baker’s theory of linear forms in logarithms (1966 onwards): Feldman
            (1971) used it to get an exponent d − τ with an explicit, tiny τ &gt; 0. For particular numbers, hypergeometric (Padé) approximations do much better.
            Baker himself (1964) proved |∛2 − p/q| &gt; 10⁻⁶·q<sup>−2.955</sup>; Michael Bennett (1997) reached exponent 2.5 with constant ¼, and Paul Voutier (2007)
            2.4325, enough to solve x³ − 2y³ = m for any m by a short computer search: see{' '}
            <Link href="/diophantine-approximation/thue-equations" className="text-module hover:underline">
              Thue Equations
            </Link>
            .
          </p>
          <p>
            No effective version of Roth’s exponent 2 + δ was known for any algebraic number of degree 3 or more for seventy years. In December 2026 one was announced
            with Lean statements but no public proofs; see{' '}
            <Link href="/diophantine-approximation/where-it-stands" className="text-module hover:underline">
              Where It Stands
            </Link>
            . An effective form of the abc conjecture would also make several of these results effective; see{' '}
            <Link href="/abc-conjecture/what-is-proved" className="text-module hover:underline">
              What Is Proved
            </Link>{' '}
            in the abc Conjecture module.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A result is effective when its bounds can be computed. Roth’s theorem is not: it bounds the number of exceptions, not their size.</li>
          <li>The proof assumes one very large solution and rules out a much larger second one, so its bound depends on a solution nobody can locate.</li>
          <li>The gap principle spaces solutions out geometrically in log q, which is why they can be counted.</li>
          <li>Explicit measures such as Bennett’s and Voutier’s for ∛2 have worse exponents than Roth’s but hold for every q, and that is what solving equations needs.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/diophantine-approximation/thue-siegel-roth" className="text-module hover:underline">
            Thue, Siegel and Roth
          </Link>{' '}
          for the exponents themselves,{' '}
          <Link href="/diophantine-approximation/liouville-numbers" className="text-module hover:underline">
            Liouville Numbers
          </Link>{' '}
          for the first effective bound, and{' '}
          <Link href="/diophantine-approximation/linear-forms-in-logarithms" className="text-module hover:underline">
            Linear Forms in Logarithms
          </Link>{' '}
          for the method that made Diophantine equations effective.
        </p>
      </SummaryCard>
    </DiophantineApproximationPageLayout>
  );
}
