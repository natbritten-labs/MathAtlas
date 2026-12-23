import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { DiophantineApproximationPageLayout } from '@/components/DiophantineApproximation/DiophantineApproximationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { StatusBoard } from '@/components/DiophantineApproximation/Status/StatusBoard';
import { ReadingTheClaim } from '@/components/DiophantineApproximation/Status/ReadingTheClaim';
import { TwoRaces } from '@/components/DiophantineApproximation/Status/TwoRaces';
import { MEASURES } from '@/lib/diophantine/measures';

export const metadata: Metadata = {
  title: 'Where It Stands | Diophantine Approximation | MathAtlas',
  description:
    'A status board dated 23 December 2026: which theorems are effective and which are not, the best irrationality measures, and the Lean proofs of effective Roth, Ridout and subspace theorems, checked independently and not yet refereed.',
};

const LINK = 'text-module hover:underline';

export default function WhereItStandsPage() {
  return (
    <DiophantineApproximationPageLayout slug="where-it-stands">
      <PageHeader title="Where It Stands" theme="teal">
        <p>
          Diophantine approximation has two kinds of theorem. Effective ones come with a bound you can compute, so a finite search settles every case.
          Ineffective ones say the exceptions are finite and stop there. Roth’s theorem, its p-adic extension by Ridout and Schmidt’s subspace theorem are
          the great results of the second kind. In December 2026 effective versions of all three were proved in Lean, where a computer checks every step.
          An independent check confirmed that Lean accepts them; mathematicians have not yet refereed them. This lesson sets out what was known, what is new,
          and what the new bounds do and do not give you.
        </p>
        <p className="mt-2 text-sm font-medium">Everything here is dated 23 December 2026 and sourced.</p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Board"
          theme="teal"
          description={
            <p>
              The main results of the subject, each marked effective, ineffective, proved, open or proved in Lean and not yet refereed. Open a card for the detail and the lesson that
              covers it.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <StatusBoard />
        </ClientOnly>
        <DeepDive title="What effective means" accentColor="teal">
          <p>
            A finiteness theorem is effective when its proof gives a number B, computable from the data, such that every exception lies below B. Then the
            exceptions can be listed: search up to B and stop. Liouville’s theorem is effective because the constant comes straight from the minimal
            polynomial. Baker’s lower bounds for linear forms in logarithms are effective, which is why Thue equations, the class number one problem and
            perfect powers in the Fibonacci sequence could be solved completely; see{' '}
            <Link href="/diophantine-approximation/linear-forms-in-logarithms" className={LINK}>
              Linear Forms in Logarithms
            </Link>
            .
          </p>
          <p>
            Roth’s proof is not. It assumes two exceptions, the second astronomically larger than the first, and derives a contradiction. That bounds how
            many exceptions there can be, but if the first one is never found, the proof says nothing about where the rest might be. The same structure runs
            through Ridout’s theorem (1957), which allows p-adic distances, and Schmidt’s subspace theorem (1972), which does Roth in several dimensions at
            once. The effective versions of December 2026 do not change what these published proofs give. The mechanism is taken apart in{' '}
            <Link href="/diophantine-approximation/ineffectivity" className={LINK}>
              Ineffectivity
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Reading the Statement"
          theme="teal"
          description={
            <p>
              The statement of effective Roth, as proved in Lean, with numbers in it. Choose an algebraic number and ε, see the threshold the statement gives,
              and set it against the exceptions a computer can actually find.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <ReadingTheClaim />
        </ClientOnly>
        <DeepDive title="The three statements, in plain words" accentColor="teal">
          <p>
            On 7 December 2026 Levent Alpöge (Anthropic) announced on X that he and a colleague, working with Claude, had proved a list of results, as reported
            by news coverage at the time: among them the abc conjecture over number fields, an effective Roth’s theorem and an effective Mordell conjecture.
            The first release was an archive of Lean files at alpo.ge, <code>statements_only.tar.gz</code>, which states the theorems precisely. Every
            file ended <code>theorem statement : Statement := sorry</code>: in Lean, <code>sorry</code> marks a proof left out. The proofs followed on 12 December,
            and Andrew Sutherland of MIT{' '}
            <a href="https://math.mit.edu/~drew/alpoge-anon-claude/" target="_blank" rel="noreferrer" className={LINK}>
              checked them independently
            </a>
            : all of them pass. On 18 December Luke Sernau released a much shorter rewriting, which passed too. Three of the files concern this module.
          </p>
          <p>
            <strong>EffectiveRoth.</strong> Let α be a root of an irreducible integer polynomial f of degree d ≥ 2, and fix n ≥ 0. If x/y is a fraction
            whose denominator satisfies log y ≥ T(d, n)·(1 + log‖f‖₁), where ‖f‖₁ is the sum of the absolute values of f’s coefficients and T(d, n) =
            2<sup>2⁶⁴·(n+1)⁶·(⌊log₂(d(n+1))⌋ + 2)⁵</sup>, then |α − x/y| &gt; y<sup>−2 − 1/(n+1)</sup>. In words: every fraction that beats Roth’s exponent 2 + ε lies
            below an explicit, computable size. That is exactly what Roth’s proof could not give. The bound is so large that it could never be searched,
            but it turns a list known only to be finite into one that could, in principle, be completed.
          </p>
          <p>
            <strong>EffectiveRidout.</strong> The same for Ridout’s theorem: for x and y coprime, |α − x/y| times the product of the p-adic sizes of x and
            y over a finite set S of primes exceeds y<sup>−2−ε</sup> once log y passes C(d, t)·(1 + log‖f‖₁ + Σ log p), with ε = 1/(t + 1) and C(d, t) =
            2<sup>((d + t + 2)<sup>(2d + 4)<sup>24(t+1)² + 2</sup></sup> + 2)<sup>16000</sup></sup>. In words: decimal approximations, or any fractions whose denominators are made of fixed
            primes, stop beating exponent 1 + ε at an explicit point. See{' '}
            <Link href="/p-adic-numbers" className={LINK}>
              p-adic Numbers
            </Link>{' '}
            for the sizes involved.
          </p>
          <p>
            <strong>EffectiveSubspace.</strong> For linear forms over a number field K in r ≥ 2 variables, any nonzero solution x of the subspace inequality
            whose height exceeds an explicit bound lies in a small hyperplane. With R forms, d = [K : ℚ] and ε = 1/(n + 1), the bound is
            singleBound = 2<sup>(16(r + R + 1))<sup>3r + 70</sup>·(d + 1)⁷(n + 1)⁶(⌊log₂((d + 1)(n + 1))⌋ + 1)⁷</sup> times the heights of the data, and the solution lies in a hyperplane y·x = 0 whose own height is at most 4<sup>r</sup>(r + 1)²(1 + the forms’ height). In words: the
            exceptional subspaces can in principle be found, not only counted. That matters for everything built on the subspace theorem, such as the finiteness of
            S-unit equations and Corvaja and Zannier’s proof of Siegel’s theorem on integer points; see{' '}
            <Link href="/diophantine-approximation/the-subspace-theorem" className={LINK}>
              The Subspace Theorem
            </Link>
            .
          </p>
          <p>
            What is left is for people to do. A proof that compiles is checked by the machine, step by step, but Sutherland notes that whether the formal
            statements say what is intended is a separate question. The arguments also have to be read, understood and refereed. The Riemann hypothesis took the
            same route in November 2026; see{' '}
            <Link href="/riemann-hypothesis/the-state-of-play" className={LINK}>
              the Riemann Hypothesis module
            </Link>
            . The proofs of abc from the same announcement are discussed in{' '}
            <Link href="/abc-conjecture/where-it-stands" className={LINK}>
              the abc Conjecture module
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Two Races for ∛2"
          theme="teal"
          description={
            <p>
              Scrub through the years. One curve is the best exponent anyone could prove for the cube root of 2; the other is the best exponent proved with
              a constant you can use.
            </p>
          }
        />
        <ClientOnly minHeight={460}>
          <TwoRaces />
        </ClientOnly>
        <DeepDive title="The best irrationality measures" accentColor="teal">
          <p>
            For transcendental constants the question is the irrationality exponent μ(α), the largest μ for which |α − p/q| &lt; q<sup>−μ</sup> has infinitely many
            solutions. Every irrational has μ ≥ 2, and almost every number has μ = 2. The table gives the best bounds published in refereed journals, and the
            strongest results announced in 2026, none of them refereed by 23 December 2026. The details and Apéry’s proof for ζ(3) are in{' '}
            <Link href="/diophantine-approximation/irrationality-measures" className={LINK}>
              Irrationality Measures
            </Link>
            .
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-muted-foreground">
                <tr>
                  <th className="py-1 pr-3 font-medium">Number</th>
                  <th className="py-1 pr-3 font-medium">Refereed bound on μ</th>
                  <th className="py-1 font-medium">2026 work (unrefereed)</th>
                </tr>
              </thead>
              <tbody>
                {MEASURES.map((m) => (
                  <tr key={m.id} className="border-t border-border/50 align-top">
                    <td className="py-1.5 pr-3 font-mono">{m.label}</td>
                    <td className="py-1.5 pr-3">
                      {m.exact ? 'exactly 2' : `≤ ${m.refereed}`} ({m.refereedWho}, {m.refereedYear})
                    </td>
                    <td className="py-1.5">{m.claim ? `${m.claim.exact ? '= 2' : `≤ ${m.claim.value}`} (${m.claim.who}, ${m.claim.date})` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            The results with μ = 2 are different in kind from the bound for ζ(3). OpenAI’s manuscript on π, dated 24 September 2026, came with a complete Lean proof, with no{' '}
            <code>sorry</code>, that MathVet and Toledo rebuilt and checked independently in October. On 12 December OpenAI released a second Lean theorem: every
            irrational real number built from a wide family of integrals has exponent 2. The family contains π and the logarithms of rational numbers, and so also π²,
            log 2 and log 3. That one passed{' '}
            <a href="https://math.mit.edu/~drew/leopoldt/" target="_blank" rel="noreferrer" className={LINK}>
              Sutherland’s checks
            </a>
            . The bounds shown for ζ(3) are preprints without a finished formal proof. An exponent of 2 says these numbers are approximated no better than a typical
            number, which is what everyone expected and nobody had proved before 2026.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Liouville’s theorem and Baker’s linear forms in logarithms are effective: they bound the size of every exception.</li>
          <li>Roth’s theorem (1955), Ridout’s theorem (1957) and the subspace theorem (1972) have published proofs that bound how many exceptions there are, not how large.</li>
          <li>For ∛2 the best published exponent with an explicit constant is 2.4325 (Voutier, 2007), against Roth’s 2 + ε.</li>
          <li>
            In December 2026 effective versions of Roth, Ridout and the subspace theorem were proved in Lean and re-checked independently. As of 23 December
            2026 they had not been refereed.
          </li>
          <li>Littlewood’s conjecture and Markov’s uniqueness conjecture are open; the Duffin–Schaeffer conjecture was proved in 2019.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/diophantine-approximation/thue-siegel-roth" className={LINK}>
            Thue, Siegel and Roth
          </Link>{' '}
          for the exponent race,{' '}
          <Link href="/diophantine-approximation/ineffectivity" className={LINK}>
            Ineffectivity
          </Link>{' '}
          for why Roth’s proof cannot find its last exception, and{' '}
          <Link href="/diophantine-approximation/thue-equations" className={LINK}>
            Thue Equations
          </Link>{' '}
          for what an effective result lets you solve.
        </p>
      </SummaryCard>
    </DiophantineApproximationPageLayout>
  );
}
