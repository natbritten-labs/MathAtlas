import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { SkolemProblemPageLayout } from '@/components/SkolemProblem/SkolemProblemPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { StatusBoard } from '@/components/SkolemProblem/Status/StatusBoard';
import { ReadingTheClaim } from '@/components/SkolemProblem/Status/ReadingTheClaim';
import { Timeline } from '@/components/SkolemProblem/Status/Timeline';
import { SKOLEM_POSITIVITY_PARTS } from '@/lib/skolem/status';

export const metadata: Metadata = {
  title: 'Where It Stands | The Skolem Problem | MathAtlas',
  description:
    'A status board dated 9 December 2026: what is decidable, what is proved, what holds under a conjecture and what is open, the unverified Lean statements of 7 December claiming decidability at every order, read with numbers in them, and a timeline from 1934.',
};

const LINK = 'text-module hover:underline';

export default function WhereItStandsPage() {
  return (
    <SkolemProblemPageLayout slug="where-it-stands">
      <PageHeader title="Where It Stands" theme="amber">
        <p>
          The Skolem problem is decidable up to order 4 and open from order 5. Around that line sit theorems that count zeros without locating them, decision
          procedures for positivity and for matrix orbits, and algorithms that work if one conjecture or another is true. On 7 December 2026 a set of Lean
          statements claimed much more: decidability at every order, with an explicit bound. This lesson sets out what was known, what was claimed, and what the
          claim would mean.
        </p>
        <p className="mt-2 text-sm font-medium">Everything here is dated 9 December 2026 and sourced.</p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Board"
          theme="amber"
          description={
            <p>
              The main results about the Skolem problem and its relatives, each marked decidable, proved, conditional, open or claimed. Open a card for the detail
              and the lesson that covers it.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <StatusBoard />
        </ClientOnly>
        <DeepDive title="Decidable, effective, conditional" accentColor="amber">
          <p>
            A problem is decidable when one algorithm answers every instance correctly and always stops. For the Skolem problem the usual route is an effective
            bound: a number B, computable from the recurrence, such that if there is a zero, there is one below B. Then a search to B decides the question. Baker’s
            theorem supplies such bounds up to order 4; see{' '}
            <Link href="/skolem-problem/orders-up-to-four" className={LINK}>
              Orders Up to Four
            </Link>
            . The Skolem–Mahler–Lech theorem, by contrast, is ineffective: it proves the zeros off the progressions are finite without bounding them, the same
            defect that afflicts Roth’s theorem; see{' '}
            <Link href="/diophantine-approximation/ineffectivity" className={LINK}>
              Ineffectivity
            </Link>
            .
          </p>
          <p>
            Conditional results come in two strengths. The algorithm of “Skolem meets Schanuel” is always correct and needs its conjectures only to be sure it
            stops; see{' '}
            <Link href="/skolem-problem/skolem-meets-schanuel" className={LINK}>
              Skolem Meets Schanuel
            </Link>
            . The result of July 2026 assuming a strengthened Cramér conjecture gives a doubly exponential bound on the zeros, true only if the conjecture is;
            the survey of July 2026 notes that even then the algorithm is far beyond practical use.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Reading the Claim"
          theme="amber"
          description={
            <p>
              The statement of 7 December, with numbers in it. Choose a recurrence; its order N and size M go into the claimed bound, which is set beside a live
              search on a scale where each step is one more exponential.
            </p>
          }
        />
        <ClientOnly minHeight={1100}>
          <ReadingTheClaim />
        </ClientOnly>
        <DeepDive title="The two files, in plain words" accentColor="amber">
          <p>
            On 7 December 2026 Levent Alpöge (Anthropic) announced results made with Claude. The public material is an archive of Lean files at alpo.ge,{' '}
            <code>statements_only.tar.gz</code> (SHA-256 8320c39d…636796, read 9 December 2026). Two files concern the Skolem problem: SkolemProblem.lean (183
            lines) and SkolemPositivity.lean (215 lines). Each ends <code>theorem statement : Statement := sorry</code>. In Lean, <code>sorry</code> stands in for
            a proof that has been left out, so these are precise statements and nothing more. No proofs are public and none of the claims can be checked.
          </p>
          <p>
            <strong>SkolemProblem.lean</strong> states seven things at once, listed in the demo. The heart is skolemBound_explicit: for every order N and every
            M, a recurrence whose coefficients and starting values are at most M in size, if it has a zero, has one at index at most skolemExplicit(N, M). That
            function is written out in full. With F = N! and P = ((2F)<sup>F+1</sup>)!, it multiplies a few large but ordinary factors, including (M + 1)<sup>P</sup>, by
            2<sup>2<sup>tower(4, 2N + F + 440)</sup></sup>, where tower(0, x) = x and tower(h + 1, x) = 2<sup>tower(h, x)</sup>. The file also defines its sequences with care: in
            recSeq the first coefficient multiplies the most recent term, as in this module, while listRecurrence, used for positivity, multiplies the oldest
            term first. If the statement is true, the Skolem problem is decidable at every order: search to the bound. No search could get there; the point
            would be that the problem is solved in principle.
          </p>
          <p>
            <strong>SkolemPositivity.lean</strong> states positivity results. On each residue class modulo skolemPeriod(k) the sequence is an exponential
            polynomial, and the file claims positivity and ultimate positivity are decidable whenever every class is “tame”. Its parts:
          </p>
          <ul className="list-disc space-y-1 pl-5">
            {SKOLEM_POSITIVITY_PARTS.map((part) => (
              <li key={part.name}>
                <span className="font-mono text-xs">{part.name}</span>: {part.says} <span className="text-muted-foreground">{part.note}</span>
              </li>
            ))}
          </ul>
          <p>
            Two features stand out. Order 5 positivity is Ouaknine and Worrell’s theorem of 2014, so that part is not new. And the one class left out at order 6,
            “critical”, has a dominant part of the form ρᵐ((Am + C)(1 − cos) + B·sin): exactly the shape of the sequences r·sin(nθ) − n(1 − cos nθ) with which
            Ouaknine and Worrell showed that deciding positivity at order 6 would compute unknown Diophantine constants. The claim stops where that known
            obstruction begins; see{' '}
            <Link href="/skolem-problem/positivity" className={LINK}>
              Positivity
            </Link>
            .
          </p>
          <p>
            Compare the Riemann hypothesis. On 20 November 2026 Alpöge released a proof of it as complete Lean code, and the Lean FRO and the Mathlib Initiative
            certified it jointly the next day; see{' '}
            <Link href="/riemann-hypothesis/the-state-of-play" className={LINK}>
              The State of Play
            </Link>
            . A formal proof that compiles is checked by the machine. A formal statement with <code>sorry</code> in place of the proof is a claim. The other
            statements in the same archive are discussed in{' '}
            <Link href="/abc-conjecture/where-it-stands" className={LINK}>
              the abc Conjecture module
            </Link>{' '}
            and{' '}
            <Link href="/diophantine-approximation/where-it-stands" className={LINK}>
              the Diophantine Approximation module
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Ninety Years"
          theme="amber"
          description={
            <p>
              From Skolem’s theorem of 1934 to the claim of 2026, dated and sourced. Filter by kind and step through.
            </p>
          }
        />
        <ClientOnly minHeight={460}>
          <Timeline />
        </ClientOnly>
        <DeepDive title="Why it has lasted" accentColor="amber">
          <p>
            Terence Tao wrote in 2007 that “it is faintly outrageous that this problem is still open; it is saying that we do not know how to decide the halting
            problem even for ‘linear’ automata”, and called the Skolem–Mahler–Lech theorem one of the simplest non-artificial results he knew with an
            ineffective bound. Richard Lipton and Kenneth Regan called the problem a “mathematical embarrassment” (People, Problems, and Proofs, 2013).
          </p>
          <p>
            The obstruction is concrete. At order 5 the hard sequences have two pairs of complex roots on one circle and a smaller real root. The dominant part
            is a sum of two cosines that can come arbitrarily close to zero, and deciding whether the small term ever cancels it exactly needs bounds on how close
            that sum can get, which linear forms in logarithms do not give; see{' '}
            <Link href="/skolem-problem/the-order-five-wall" className={LINK}>
              The Order-Five Wall
            </Link>
            . For the logic of deciding and not deciding, see{' '}
            <Link href="/logic/incompleteness" className={LINK}>
              Incompleteness
            </Link>{' '}
            and{' '}
            <Link href="/computational-complexity" className={LINK}>
              Computational Complexity
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Decidable up to order 4 (1984–85; all algebraic sequences, Bacik 2025), in coRP there (SODA 2026), and open from order 5 in the published literature.</li>
          <li>Positivity is decidable up to order 5 and for simple sequences up to order 9; at order 6 it is tied to unsolved questions about Diophantine constants.</li>
          <li>Under conjectures the problem is decidable for simple sequences (2022) and for all sequences (July 2026), with very different guarantees.</li>
          <li>
            On 7 December 2026 decidability at every order was claimed, with an explicit bound, in Lean statements with no proofs: unverified as of 9 December
            2026. The bound is a tower of six 2s, so it would settle the problem in principle and never in practice.
          </li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/skolem-problem/does-it-ever-hit-zero" className={LINK}>
            Does It Ever Hit Zero?
          </Link>{' '}
          for the problem itself,{' '}
          <Link href="/skolem-problem/counting-zeros" className={LINK}>
            Counting Zeros
          </Link>{' '}
          for bounds that count without locating, and{' '}
          <Link href="/diophantine-approximation/where-it-stands" className={LINK}>
            Where It Stands
          </Link>{' '}
          in Diophantine Approximation for the effective Roth claims from the same archive.
        </p>
      </SummaryCard>
    </SkolemProblemPageLayout>
  );
}
