import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { DiophantineApproximationPageLayout } from '@/components/DiophantineApproximation/DiophantineApproximationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { ExponentRace } from '@/components/DiophantineApproximation/Roth/ExponentRace';
import { CountTheSolutions } from '@/components/DiophantineApproximation/Roth/CountTheSolutions';
import { CountByExponent } from '@/components/DiophantineApproximation/Roth/CountByExponent';

export const metadata: Metadata = {
  title: 'Thue, Siegel and Roth | Diophantine Approximation | MathAtlas',
  description:
    'The exponent race for algebraic numbers, from Liouville’s d through Thue’s d/2 + 1, Siegel’s 2√d and Dyson’s √(2d) to Roth’s 2 + ε. Count every fraction p/q with |α − p/q| < q^(−μ) for ∛2 and other algebraic numbers out to 10¹⁰⁰, live.',
};

export default function ThueSiegelRothPage() {
  return (
    <DiophantineApproximationPageLayout slug="thue-siegel-roth">
      <PageHeader title="Thue, Siegel and Roth" theme="teal">
        <p>
          Liouville proved that an algebraic number of degree d has only finitely many fractions with |α − p/q| &lt; q<sup>−μ</sup> once μ is
          larger than d. For the cube root of 2 that means exponent 3, while its convergents only ever seem to manage a little more than 2. Closing
          that gap took a century. Axel Thue lowered the exponent in 1909, Carl Ludwig Siegel in 1921, Freeman Dyson and Aleksandr Gelfond in 1947,
          and Klaus Roth reached the end in 1955: for every algebraic α and every ε &gt; 0, only finitely many p/q satisfy |α − p/q| &lt; q
          <sup>−2−ε</sup>. Roth received the Fields Medal for it in 1958.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Exponent Race"
          theme="teal"
          description={
            <p>
              Move through the years to see each theorem’s exponent, as a function of the degree, and compare with what the convergents of √2, ∛2
              and ⁴√2 actually achieve far out.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <ExponentRace />
        </ClientOnly>
        <DeepDive title="What each step needed" accentColor="teal">
          <p>
            Thue’s idea (Journal für die reine und angewandte Mathematik 135, 1909) was to stop working with one fraction at a time. Suppose α has
            two unusually good approximations p₁/q₁ and p₂/q₂, the second far larger. Build a polynomial P(x, y) with integer coefficients, not too
            large, vanishing to high order at (α, α). Then P(p₁/q₁, p₂/q₂) is tiny, yet it is a rational number with a known denominator, so if it is
            non-zero it cannot be tiny. The hard part is showing P, or a low derivative of it, does not vanish at the point. That gave exponent d/2 +
            1, below d for every d ≥ 3, and with it Thue’s theorem on the equations F(x, y) = m: see{' '}
            <Link href="/diophantine-approximation/thue-equations" className="text-module hover:underline">
              Thue Equations
            </Link>
            .
          </p>
          <p>
            Siegel (Mathematische Zeitschrift 10, 1921) optimised the polynomial and got the minimum of d/(s + 1) + s over s, about 2√d. Dyson (Acta
            Mathematica 79, 1947) and, independently, Gelfond reached √(2d). Each kept two variables. Roth (Mathematika 2, 1955) used polynomials in
            m variables, one for each of m good approximations, and proved a non-vanishing statement, now called Roth’s lemma, strong enough to push
            the exponent all the way to 2 + ε as m grows.
          </p>
          <p>
            Exponent 2 is the right answer: Dirichlet gives every irrational infinitely many fractions with exponent 2, and Khintchine showed that
            almost every real number has nothing better. Roth’s theorem says algebraic numbers behave like typical numbers in this respect.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Count the Solutions"
          theme="teal"
          description={
            <p>
              Every fraction p/q in lowest terms with q up to 10<sup>L</sup> that gets within q<sup>−μ</sup> of the chosen number, found by an
              exhaustive search. Each dot is one fraction, placed by the size of q and the exponent it achieves.
            </p>
          }
        />
        <ClientOnly minHeight={540}>
          <CountTheSolutions />
        </ClientOnly>
        <DeepDive title="Why the search is complete" accentColor="teal">
          <p>
            Legendre proved that if |α − p/q| &lt; 1/(2q²), then p/q is a convergent of α. For μ &gt; 2 the threshold q<sup>−μ</sup> is below 1/(2q²)
            as soon as q<sup>μ−2</sup> &gt; 2, that is for q above q₀ = 2<sup>1/(μ−2)</sup>. So the search tries every q up to q₀ (for μ = 2.05 that is
            2²⁰, about a million, done in double precision with each candidate confirmed exactly) and only the convergents beyond it. The convergents
            come from α computed to 260 certain digits in BigInt, enough to judge every q up to 10¹⁰⁰.
          </p>
          <p>
            Most solutions have small q, where the exponent is inflated by small constants: 7/5 is within 0.0142 of √2, which is 5 to the power −2.64. Far out,
            a solution needs a large partial quotient. ∛2 has a 534 among its first forty partial quotients, which is why it has a solution near 10¹⁷
            that is better than its neighbours.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Finite, but How Many?"
          theme="teal"
          description={
            <p>
              The same search read off for every μ at once: how many solutions there are up to four horizons. Roth says every curve is finite for μ
              &gt; 2.
            </p>
          }
        />
        <ClientOnly minHeight={500}>
          <CountByExponent />
        </ClientOnly>
        <DeepDive title="What Roth’s theorem does not say" accentColor="teal">
          <p>
            Roth’s proof bounds the number of exceptions. Davenport and Roth (1955) made that count explicit, and Jan-Hendrik Evertse (arXiv
            1008.2268) showed that |α − p/q| &lt; H<sup>−2−δ</sup>, with H = max(|p|, q), has at most 2²⁵·δ⁻³·log(2d)·log(δ⁻¹·log(2d))
            “large” solutions, those with H at least max(H(α), 2), where H(α) is the height of α’s minimal polynomial. What no one could extract from
            the proof was a bound on their size. The argument starts by assuming two solutions far apart and derives a contradiction, so it says
            nothing about a single solution at 10<sup>1000</sup>. For larger μ the curves above stop changing long before 10¹⁰⁰, and that is evidence, not proof. This is the subject of{' '}
            <Link href="/diophantine-approximation/ineffectivity" className="text-module hover:underline">
              Ineffectivity
            </Link>
            , and of the unverified December 2026 claims in{' '}
            <Link href="/diophantine-approximation/where-it-stands" className="text-module hover:underline">
              Where It Stands
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>The exponent for algebraic numbers of degree d fell from d (Liouville, 1844) to d/2 + 1 (Thue, 1909), about 2√d (Siegel, 1921), √(2d) (Dyson and Gelfond, 1947) and 2 + ε (Roth, 1955).</li>
          <li>Each step used auxiliary polynomials and two or more hypothetical very good approximations.</li>
          <li>For each μ &gt; 2 an algebraic number has finitely many p/q within q<sup>−μ</sup>, and an exhaustive search to 10¹⁰⁰ finds only a handful.</li>
          <li>Roth bounds how many exceptions there are, not how large: only Liouville’s bound is effective.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/diophantine-approximation/liouville-numbers" className="text-module hover:underline">
            Liouville Numbers
          </Link>{' '}
          for the exponent d and its proof,{' '}
          <Link href="/diophantine-approximation/ineffectivity" className="text-module hover:underline">
            Ineffectivity
          </Link>{' '}
          for why the last exception cannot be found, and{' '}
          <Link href="/diophantine-approximation/the-subspace-theorem" className="text-module hover:underline">
            The Subspace Theorem
          </Link>{' '}
          for Schmidt’s version in higher dimensions.
        </p>
      </SummaryCard>
    </DiophantineApproximationPageLayout>
  );
}
