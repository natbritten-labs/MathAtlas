import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { SkolemProblemPageLayout } from '@/components/SkolemProblem/SkolemProblemPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { DominantVersusRest } from '@/components/SkolemProblem/Dominant/DominantVersusRest';
import { RatioToOne } from '@/components/SkolemProblem/Dominant/RatioToOne';
import { ThresholdRace } from '@/components/SkolemProblem/Dominant/ThresholdRace';

export const metadata: Metadata = {
  title: 'Dominant Roots | The Skolem Problem | MathAtlas',
  description:
    'When one real characteristic root is strictly largest, a linear recurrence is eventually nonzero and an explicit threshold says from when. Compute the threshold, watch the other parts decay, and race it against the last zero.',
};

const LINK = 'text-module hover:underline';

export default function DominantRootsPage() {
  return (
    <SkolemProblemPageLayout slug="dominant-roots">
      <PageHeader title="Dominant Roots" theme="amber">
        <p>
          The closed form u(n) = Σ Pᵢ(n)λᵢⁿ is a sum of parts that grow at different rates. If one real root λ is strictly larger in modulus than every other
          root, its part D(n) = P(n)λⁿ eventually outweighs all the rest put together. From then on u(n) has the sign of D(n), and in particular is never zero. The
          point that turns this into an algorithm is that “eventually” can be made explicit: there is a computable N with u(n) ≠ 0 for every n ≥ N, and the zeros
          below N can simply be searched for. For these sequences the Skolem Problem is easy.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Dominant Part and the Rest"
          theme="amber"
          description={
            <p>
              The size of the dominant part against a bound on everything else, on a log scale. Where the two curves separate for good, the threshold N appears, and
              every zero lies to its left.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <DominantVersusRest />
        </ClientOnly>
        <DeepDive title="Computing the threshold" accentColor="amber">
          <p>
            Let λ be the dominant root, P(n) = c₀ + c₁n + … + c<sub>d</sub>n<sup>d</sup> its polynomial, and λᵢ, Pᵢ the others, with ρᵢ = |λᵢ|/|λ| &lt; 1. Divide everything by
            n<sup>d</sup>|λ|ⁿ. The dominant part is at least L(n) = |c<sub>d</sub>| − Σ<sub>j&lt;d</sub> |c<sub>j</sub>|·n<sup>j−d</sup>, which increases with n, and the rest is at most B(n) =
            Σᵢ Σⱼ |c<sub>ij</sub>|·n<sup>j−d</sup>·ρᵢⁿ, a sum of terms n<sup>e</sup>ρⁿ, each of which decreases once n ≥ e/ln(1/ρ). Past that point the first N with L(N) &gt;
            B(N) works for every later n too: L only rises and B only falls. A search over the earlier indices then lowers N as far as the inequality holds at each.
          </p>
          <p>
            Two details matter. The analysis must use the minimal recurrence of the sequence, since the starting values can give the largest root a coefficient of
            exactly 0, and then a smaller root is in charge. And the bound uses the triangle inequality, so N is a safe threshold rather than the exact last moment
            the rest could cancel the dominant part; in practice it often lands just one step past the last zero. The argument is a proof, but the demo evaluates it
            with closed-form coefficients computed in floating point, so it keeps a safety margin; the module’s tests check each preset’s threshold against exact
            integer terms far beyond it. A certified version would bound the roots and coefficients with interval arithmetic.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Ratio Tends to One"
          theme="amber"
          description={
            <p>
              Divide each term by its dominant part. The ratio u(n)/D(n) approaches 1, and the gap shrinks geometrically, by about the ratio of the two largest moduli
              at every step.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <RatioToOne />
        </ClientOnly>
        <DeepDive title="Nearest integers" accentColor="amber">
          <p>
            For Fibonacci the rest is −ψⁿ/√5 with |ψ| ≈ 0.618, which is below ½ for every n ≥ 0. So F(n) is the integer nearest to φⁿ/√5: the dominant part alone
            determines the sequence, with the small part only supplying the rounding. The same happens whenever the dominant root is real and every other root lies
            inside the unit circle: from some point on, the dominant part is within ½ of an integer, and that integer is the term.
          </p>
          <p>
            The rate of decay is what sets the threshold. With ratio ρ the rest loses a factor of ten every log(1/10)/log ρ steps: about two and a half steps for Fibonacci (ρ ≈ 0.382),
            but more than twenty when ρ = 0.9, as in the “Close race” example. A dominant root that only barely dominates makes a late threshold, even if the
            zeros all come early.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Threshold Against Last Zero"
          theme="amber"
          description={
            <p>
              A row of sequences, from the presets and drawn at random: the threshold each one gets, and every zero below it. The threshold always comes after the
              last zero. Sequences with a tie at the top fall outside the method.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <ThresholdRace />
        </ClientOnly>
        <DeepDive title="When the largest roots tie" accentColor="amber">
          <p>
            The argument needs one root strictly ahead. For an integer sequence the largest roots tie in two common ways. A real root and its negative, λ and −λ,
            have ratio −1, a root of unity, so the sequence is degenerate and splits into subsequences, each of which may have a single dominant root again (see{' '}
            <Link href="/skolem-problem/zeros-in-progressions" className={LINK}>
              Zeros in Progressions
            </Link>
            ). A complex root always comes with its conjugate of the same modulus, and the pair contributes 2|c||λ|ⁿcos(nθ + φ), which changes sign infinitely
            often. No threshold of this kind exists then, and a much deeper tool, Baker’s theorem, is needed: see{' '}
            <Link href="/skolem-problem/orders-up-to-four" className={LINK}>
              Orders Up to Four
            </Link>
            .
          </p>
          <p>
            A single dominant root settles positivity as well as zeros: if it is positive and the leading coefficient of its polynomial is positive, the sequence is eventually positive, from
            the same threshold. The interesting positivity questions also start with ties; see{' '}
            <Link href="/skolem-problem/positivity" className={LINK}>
              Positivity
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>If one real root is strictly largest in modulus, its part eventually outweighs everything else, and the sequence takes its sign.</li>
          <li>Monotone bounds on the dominant part and on the rest give an explicit threshold N with u(n) ≠ 0 for all n ≥ N.</li>
          <li>A search below N then finds every zero, so the Skolem Problem is decidable for these sequences.</li>
          <li>The rest shrinks like ρⁿ, ρ the ratio of the two largest moduli; ρ close to 1 means a late threshold.</li>
          <li>A tie at the top, above all a complex-conjugate pair, defeats the method.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/skolem-problem/linear-recurrences" className={LINK}>
            Linear Recurrences
          </Link>{' '}
          for the closed form and its roots,{' '}
          <Link href="/skolem-problem/orders-up-to-four" className={LINK}>
            Orders Up to Four
          </Link>{' '}
          for a dominant complex pair, and{' '}
          <Link href="/linear-algebra" className={LINK}>
            Linear Algebra
          </Link>{' '}
          for eigenvalues and powers of matrices.
        </p>
      </SummaryCard>
    </SkolemProblemPageLayout>
  );
}
