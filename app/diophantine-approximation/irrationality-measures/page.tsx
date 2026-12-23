import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { DiophantineApproximationPageLayout } from '@/components/DiophantineApproximation/DiophantineApproximationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { ConvergentExponents } from '@/components/DiophantineApproximation/Measures/ConvergentExponents';
import { RecordsChart } from '@/components/DiophantineApproximation/Measures/RecordsChart';
import { AperyDemo } from '@/components/DiophantineApproximation/Measures/AperyDemo';

export const metadata: Metadata = {
  title: 'Irrationality Measures | Diophantine Approximation | MathAtlas',
  description:
    'The irrationality exponent μ(α) for e, π, log 2 and ζ(3): exponents computed from 1,200 certain digits, the refereed records, the 2026 work beyond them, and Apéry’s proof that ζ(3) is irrational, run live in exact arithmetic.',
};

const LINK = 'text-module hover:underline';

export default function IrrationalityMeasuresPage() {
  return (
    <DiophantineApproximationPageLayout slug="irrationality-measures">
      <PageHeader title="Irrationality Measures" theme="teal">
        <p>
          The irrationality exponent μ(α) is the largest μ for which |α − p/q| &lt; q<sup>−μ</sup> has infinitely many solutions. It is at least 2 for every
          irrational, by Dirichlet’s theorem; it is exactly 2 for every algebraic irrational, by Roth’s; it is 2 for almost every real number, by
          Khintchine’s; and it is infinite for Liouville numbers. For the famous constants it is usually unknown, and the best one can do is an upper
          bound, called an irrationality measure.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="What the Digits Say"
          theme="teal"
          description={
            <p>
              Each convergent pₙ/qₙ achieves some exponent. The irrationality exponent is how high those exponents keep reaching as q grows. Discard the
              small convergents and watch what is left.
            </p>
          }
        />
        <ClientOnly minHeight={520}>
          <ConvergentExponents />
        </ClientOnly>
        <DeepDive title="Why μ(e) = 2" accentColor="teal">
          <p>
            Euler found the pattern e = [2; 1, 2, 1, 1, 4, 1, 1, 6, …] in 1737, and it holds for every term. The exponent of a convergent is about 2 +
            log aₙ₊₁ / log qₙ, since |α − pₙ/qₙ| is close to 1/(aₙ₊₁qₙ²). For e, aₙ₊₁ grows linearly in n while log qₙ grows like n log n, so the extra
            term tends to 0 and μ(e) = 2. C. S. Davis (1978) found the exact order: the best approximations to e come within about log log q / (2q² log q),
            and no closer, infinitely often.
          </p>
          <p>
            For π no pattern is known, and the digits cannot decide the question. If a partial quotient of size q<sup>10</sup> appeared somewhere past the
            millionth term, μ(π) would not change, because one exception does not make a limsup; but if such terms kept appearing, μ(π) would be larger
            than 2. Only a proof can rule that out. The same continued fractions, and how their convergents approach, are in{' '}
            <Link href="/diophantine-approximation/continued-fractions" className={LINK}>
              Continued Fractions and Best Approximations
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Records"
          theme="teal"
          description={
            <p>
              The best upper bounds published in refereed journals, beside the 2026 work. Switch the 2026 marks on and off, and follow the bound for π back to Kurt
              Mahler’s 42 in 1953.
            </p>
          }
        />
        <ClientOnly minHeight={520}>
          <RecordsChart />
        </ClientOnly>
        <DeepDive title="How a measure is proved, and the 2026 results" accentColor="teal">
          <p>
            Almost every irrationality measure is proved the same way. Construct integers bₙ and aₙ (or a sequence of linear forms bₙα − aₙ) that are
            not zero but are very small, with |bₙα − aₙ| ≈ e<sup>−λn</sup>, while bₙ ≈ e<sup>κn</sup> after clearing denominators. If this works, then μ(α) ≤ 1 + κ/λ.
            Apéry’s construction for ζ(3) gives κ = 4 log(1 + √2) + 3 and λ = 4 log(1 + √2) − 3, so μ(ζ(3)) ≤ 13.42; Rhin and Viola (2001) got 5.514 by
            choosing the integrals more cleverly and exploiting a group of symmetries that removes common factors. For π the constructions go back to Mahler
            (1953) and pass through Hata (1993) and Salikhov (2008) to Zeilberger and Zudilin (2020), 7.103205334137.
          </p>
          <p>
            In 2026 several groups announced much stronger results. The biggest is OpenAI’s proof that the irrationality exponent of π is 2, in a
            manuscript dated 24 September and released with github.com/openai/math (entry 017) in October: for every ε &gt; 0 and all sufficiently large q,
            |π − p/q| ≥ q<sup>−2−ε</sup>. It comes with a complete Lean proof, with no <code>sorry</code>, which MathVet rebuilt and checked on 8 October, and a
            separate check by Toledo, with Lean’s kernel and the independent checker nanoda, passed on 10 October. So the theorem is machine-checked, although no human referee has yet
            published on it, and 7.103 is now only the best bound in a refereed journal.
          </p>
          <p>
            On 12 December OpenAI released a second Lean theorem that reaches much further: every irrational real number built from a wide family of integrals has exponent 2. The
            family contains π and the logarithm of every positive rational, so π², log 2 and log 3 are covered as well.{' '}
            <a href="https://math.mit.edu/~drew/leopoldt/" target="_blank" rel="noreferrer" className={LINK}>
              Andrew Sutherland’s independent checks
            </a>{' '}
            all passed. A preprint by Jingwen Liu, Kai Jiang and Pingwen Zhang (arXiv:2610.10192, version 3 of 5 November) had already given μ(log r) = 2 for
            every positive rational r ≠ 1, without a formal proof. For ζ(3) the results are bounds. Preprints by David Niedbala
            Giraudin lowered the bounds for ζ(3) to 5.51388 and for ζ(2) = π²/6 to 5.0193784, and smaller bounds have been announced since: 4.612 for ζ(3)
            by Morley Davidson and Aravind Raja (arXiv:2612.04171, 2 December). As of 23 December 2026 none of these had appeared in a refereed journal. The status board in{' '}
            <Link href="/diophantine-approximation/where-it-stands" className={LINK}>
              Where It Stands
            </Link>{' '}
            keeps them dated.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Apéry’s ζ(3)"
          theme="teal"
          description={
            <p>
              In 1978 Roger Apéry proved that ζ(3) = 1 + 1/8 + 1/27 + … is irrational. Run his two sequences, clear their denominators, and watch an
              integer combination of 1 and ζ(3) shrink towards zero without reaching it. Then suppose ζ(3) were a fraction, and see where that fails.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <AperyDemo />
        </ClientOnly>
        <DeepDive title="The argument in full" accentColor="teal">
          <p>
            Apéry announced the result at the Journées Arithmétiques in Marseille in June 1978, with a proof few in the audience believed at first; Henri
            Cohen, Hendrik Lenstra and Alf van der Poorten checked it within weeks, and van der Poorten’s account, “A proof that Euler missed” (Mathematical
            Intelligencer, 1979), made it famous. The ingredients fit on a page. The recurrence n³uₙ = (34n³ − 51n² + 27n − 5)uₙ₋₁ − (n − 1)³uₙ₋₂ has two
            solutions: bₙ = Σₖ C(n, k)²·C(n + k, k)², which are integers, and aₙ, with 2dₙ³aₙ an integer, where dₙ = lcm(1, 2, …, n). Both grow like (1 +
            √2)<sup>4n</sup>, and bₙζ(3) − aₙ shrinks like (1 + √2)<sup>−4n</sup>.
          </p>
          <p>
            By the prime number theorem dₙ = e<sup>n + o(n)</sup>, so the integer combination 2dₙ³(bₙζ(3) − aₙ) has size about e<sup>3n</sup>·(1 + √2)<sup>−4n</sup> = (e³ / 33.97)<sup>n</sup>,
            which tends to 0 since e³ ≈ 20.09. It is never zero. If ζ(3) = P/Q, each combination would be an integer divided by Q, nonzero, hence at least
            1/Q in size, which a sequence tending to 0 cannot stay above. So ζ(3) is irrational. For ζ(5), ζ(7), … the
            published results stop short: Tanguy Rivoal (2000) showed that infinitely many of the odd zeta values are irrational, and Wadim Zudilin (2001) that at
            least one of ζ(5), ζ(7), ζ(9), ζ(11) is. In December 2026 OpenAI released a Lean proof that every one of them is irrational. It passed Sutherland’s
            checks and is not yet refereed.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>μ(α) ≥ 2 for every irrational, = 2 for algebraic irrationals (Roth) and almost every number (Khintchine), and = ∞ for Liouville numbers.</li>
          <li>Finite data never determine μ: e is settled by a proved pattern in its continued fraction, π by no pattern at all.</li>
          <li>Bounds in refereed journals as of 23 December 2026: π 7.103, π² 5.095, log 2 3.575, log 3 5.116, ζ(3) 5.514. The 2026 work goes much lower: exponent 2 for π, π², log 2 and log 3 has a machine-checked proof, not yet refereed.</li>
          <li>Apéry (1978): an integer combination of 1 and ζ(3) that tends to 0 without vanishing proves ζ(3) irrational, with μ(ζ(3)) ≤ 13.42.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/diophantine-approximation/liouville-numbers" className={LINK}>
            Liouville Numbers
          </Link>{' '}
          for numbers with μ = ∞,{' '}
          <Link href="/diophantine-approximation/metric-theory" className={LINK}>
            Almost Every Number
          </Link>{' '}
          for why μ = 2 is typical, and the Riemann Hypothesis module for the zeta function itself.
        </p>
      </SummaryCard>
    </DiophantineApproximationPageLayout>
  );
}
