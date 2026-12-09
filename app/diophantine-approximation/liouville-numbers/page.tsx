import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { DiophantineApproximationPageLayout } from '@/components/DiophantineApproximation/DiophantineApproximationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { LiouvilleFloor } from '@/components/DiophantineApproximation/Liouville/LiouvilleFloor';
import { LiouvilleConstant } from '@/components/DiophantineApproximation/Liouville/LiouvilleConstant';
import { BuildALiouvilleNumber } from '@/components/DiophantineApproximation/Liouville/BuildALiouvilleNumber';

export const metadata: Metadata = {
  title: 'Liouville Numbers | Diophantine Approximation | MathAtlas',
  description:
    'Liouville’s theorem of 1844: an algebraic number of degree d cannot be approximated better than c/q^d, because q^d·f(p/q) is a non-zero integer. Liouville’s constant Σ10^(−k!) can be, so it is transcendental, one of the first numbers ever proved to be. Check the integers exactly and build your own Liouville numbers.',
};

export default function LiouvilleNumbersPage() {
  return (
    <DiophantineApproximationPageLayout slug="liouville-numbers">
      <PageHeader title="Liouville Numbers" theme="teal">
        <p>
          A number is algebraic if it solves a polynomial equation with integer coefficients, like √2 or the cube root of 2, and transcendental if it
          does not. By 1844 nobody had shown that a single transcendental number exists. Joseph Liouville did it that year with an argument about
          approximation: algebraic numbers resist fractions, so a number that fractions approach too well cannot be algebraic. Then he wrote one down.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Integer That Cannot Be Zero"
          theme="teal"
          description={
            <p>
              For each convergent p/q of an algebraic α with minimal polynomial f of degree d, compute the whole number q<sup>d</sup>·f(p/q) exactly, and plot
              q<sup>d</sup>·|α − p/q| against Liouville’s explicit floor.
            </p>
          }
        />
        <ClientOnly minHeight={520}>
          <LiouvilleFloor />
        </ClientOnly>
        <DeepDive title="Liouville’s proof" accentColor="teal">
          <p>
            Let f(x) = c<sub>d</sub>x<sup>d</sup> + … + c<sub>0</sub> be the minimal polynomial of α, irreducible with integer coefficients and
            degree d ≥ 2. For a fraction p/q, the number q<sup>d</sup>·f(p/q) = c<sub>d</sub>p<sup>d</sup> + c<sub>d−1</sub>p<sup>d−1</sup>q + … +
            c<sub>0</sub>q<sup>d</sup> is an integer. It is not zero, because an irreducible polynomial of degree 2 or more has no rational root. So
            |f(p/q)| ≥ 1/q<sup>d</sup>.
          </p>
          <p>
            On the other side, f(α) = 0, and by the mean value theorem |f(p/q)| = |f(p/q) − f(α)| ≤ M·|α − p/q|, where M bounds |f′| near α.
            Together, |α − p/q| ≥ 1/(M·q<sup>d</sup>). The constant is explicit: the demo computes it from the coefficients. That makes Liouville’s
            theorem effective, unlike the sharper exponents in{' '}
            <Link href="/diophantine-approximation/thue-siegel-roth" className="text-module hover:underline">
              Thue, Siegel and Roth
            </Link>
            .
          </p>
          <p>
            In degree 2 the bound is the truth: the convergents of √2 have q²·|√2 − p/q| close to 1/(2√2), and p² − 2q² is always ±1, Pell’s
            equation. In degree 3 and above, the convergents come about 1/q² close, much closer than the c/q<sup>d</sup> Liouville guarantees, so the
            bars climb away from the floor.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Liouville’s Constant"
          theme="teal"
          description={
            <p>
              L = Σ 10<sup>−k!</sup> = 0.110001000000000000000001000… has 1s at places 1, 2, 6, 24, 120, … Cut it off after the k-th 1 and see how close the
              fraction is.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <LiouvilleConstant />
        </ClientOnly>
        <DeepDive title="Why L is transcendental" accentColor="teal">
          <p>
            The k-th truncation is p/q with q = 10<sup>k!</sup>, and it agrees with L until place (k + 1)!, so |L − p/q| is about 10<sup>−(k+1)!</sup>{' '}
            = q<sup>−(k+1)</sup>. If L were algebraic of degree d, Liouville’s theorem would give |L − p/q| ≥ c/q<sup>d</sup> for every truncation.
            But once k ≥ d the truncations come within q<sup>−(k+1)</sup>, and q<sup>−(k+1)</sup> &lt; c/q<sup>d</sup> as soon as q is large. So L is
            not algebraic of degree d, for any d.
          </p>
          <p>
            Liouville announced the theorem in the Comptes Rendus in 1844 and published the full paper, with the constant in base 10, in 1851. Charles
            Hermite proved e transcendental in 1873 and Ferdinand von Lindemann did π in 1882; neither number is a Liouville number. A year after
            Hermite, Georg Cantor showed that the algebraic numbers are countable and the reals are not, so almost every real number is
            transcendental, without exhibiting one. See{' '}
            <Link href="/set-theory/uncountable-sets" className="text-module hover:underline">
              Uncountable Sets
            </Link>{' '}
            in the Set Theory module.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Build Your Own"
          theme="teal"
          description={
            <p>
              Put 1s at places g(1), g(2), g(3), … in some base and nothing else. How fast must the gaps grow for the truncations to prove the number
              transcendental?
            </p>
          }
        />
        <ClientOnly minHeight={540}>
          <BuildALiouvilleNumber />
        </ClientOnly>
        <DeepDive title="How many Liouville numbers are there?" accentColor="teal">
          <p>
            A Liouville number is an irrational α with, for every n, some p/q (q ≥ 2) satisfying |α − p/q| &lt; q<sup>−n</sup>. Changing the digits of
            Liouville’s constant between its 1s, choosing 0 or 1 freely in the places k! + 1, gives a different Liouville number for each choice, so
            there are uncountably many. Yet together they have length zero: for each n, the reals within q<sup>−n</sup> of some p/q in [0, 1] have
            total length at most Σ (q + 1)·2q<sup>−n</sup>, which shrinks to 0 as n grows. They are a dense, uncountable set of measure zero, a
            standard example in{' '}
            <Link href="/real-analysis" className="text-module hover:underline">
              Real Analysis
            </Link>
            .
          </p>
          <p>
            Liouville’s exponent d decides how fast the gaps must grow for his theorem alone. Gaps growing like 3<sup>k</sup> give exponent 3, enough
            to rule out rational and quadratic numbers but not cubics. Roth’s theorem (1955) covers every exponent above 2, so it settles 3<sup>k</sup>
            {' '}too; see{' '}
            <Link href="/diophantine-approximation/thue-siegel-roth" className="text-module hover:underline">
              Thue, Siegel and Roth
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>If α is algebraic of degree d, then q<sup>d</sup>·f(p/q) is a non-zero integer, so |α − p/q| ≥ c/q<sup>d</sup> with an explicit c (Liouville, 1844).</li>
          <li>Σ 10<sup>−k!</sup> is approximated to within q<sup>−(k+1)</sup> by its truncations, beyond every exponent d, so it is transcendental.</li>
          <li>Liouville’s numbers were the first explicit transcendental numbers; e and π followed in 1873 and 1882 by different methods.</li>
          <li>Liouville numbers are uncountable but have measure zero, and Liouville’s exponent d is sharp only for quadratics.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/diophantine-approximation/thue-siegel-roth" className="text-module hover:underline">
            Thue, Siegel and Roth
          </Link>{' '}
          for how the exponent d came down to 2,{' '}
          <Link href="/diophantine-approximation/irrationality-measures" className="text-module hover:underline">
            Irrationality Measures
          </Link>{' '}
          for the exponents of e, π and ζ(3), and{' '}
          <Link href="/diophantine-approximation/ineffectivity" className="text-module hover:underline">
            Ineffectivity
          </Link>{' '}
          for why Liouville’s explicit constant matters.
        </p>
      </SummaryCard>
    </DiophantineApproximationPageLayout>
  );
}
