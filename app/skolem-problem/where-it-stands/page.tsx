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
    'A status board dated 23 December 2026: what is decidable, what is proved, what holds under a conjecture and what is open, the Lean proof of decidability at every order, checked independently and not yet refereed, read with numbers in it, and a timeline from 1934.',
};

const LINK = 'text-module hover:underline';

export default function WhereItStandsPage() {
  return (
    <SkolemProblemPageLayout slug="where-it-stands">
      <PageHeader title="Where It Stands" theme="amber">
        <p>
          The published theorems decide the Skolem problem up to order 4 and no further. In December 2026 a proof written in Lean, where a computer checks every
          step, covered every order, with an explicit bound. An independent check confirmed that Lean accepts it; mathematicians have not yet refereed it. Around that line sit theorems that count zeros without locating them, decision
          procedures for positivity and for matrix orbits, and algorithms that work if one conjecture or another is true. This
          lesson sets out what was known, what is new, and what the new bound does and does not give you.
        </p>
        <p className="mt-2 text-sm font-medium">Everything here is dated 23 December 2026 and sourced.</p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Board"
          theme="amber"
          description={
            <p>
              The main results about the Skolem problem and its relatives, each marked decidable, proved, conditional, open or proved in Lean and not yet refereed. Open a card for the detail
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
            . The Skolem–Mahler–Lech theorem, by contrast, has an ineffective classical proof: it shows the zeros off the progressions are finite without bounding them, the same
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
          title="Reading the Statement"
          theme="amber"
          description={
            <p>
              The new theorem, with numbers in it. Choose a recurrence; its order N and size M go into the bound, which is set beside a live
              search on a scale where each step is one more exponential.
            </p>
          }
        />
        <ClientOnly minHeight={1100}>
          <ReadingTheClaim />
        </ClientOnly>
        <DeepDive title="The two files, in plain words" accentColor="amber">
          <p>
            On 7 December 2026 Levent Alpöge (Anthropic) announced results proved with a colleague, not yet named, and with Claude. The first release was an archive of Lean files at alpo.ge,{' '}
            <code>statements_only.tar.gz</code> (SHA-256 8320c39d…636796, read 9 December 2026). Two files concern the Skolem problem: SkolemProblem.lean (183
            lines) and SkolemPositivity.lean (215 lines). Each ended <code>theorem statement : Statement := sorry</code>. In Lean, <code>sorry</code> stands in for
            a proof that has been left out. The proofs followed on 12 December, and Andrew Sutherland of MIT{' '}
            <a href="https://math.mit.edu/~drew/alpoge-anon-claude/" target="_blank" rel="noreferrer" className={LINK}>
              checked them independently
            </a>
            : all of them pass. On 18 December Luke Sernau released a much shorter rewriting, which passed too.
          </p>
          <p>
            <strong>SkolemProblem.lean</strong> states seven things at once, listed in the demo. The heart is skolemBound_explicit: for every order N and every
            M, a recurrence whose coefficients and starting values are at most M in size, if it has a zero, has one at index at most skolemExplicit(N, M). That
            function is written out in full. With F = N! and P = ((2F)<sup>F+1</sup>)!, it multiplies a few large but ordinary factors, including (M + 1)<sup>P</sup>, by
            2<sup>2<sup>tower(4, 2N + F + 440)</sup></sup>, where tower(0, x) = x and tower(h + 1, x) = 2<sup>tower(h, x)</sup>. The file also defines its sequences with care: in
            recSeq the first coefficient multiplies the most recent term, as in this module, while listRecurrence, used for positivity, multiplies the oldest
            term first. So the Skolem problem is decidable at every order: search to the bound. No search could get there; the point
            is that the problem is solved in principle.
          </p>
          <p>
            <strong>SkolemPositivity.lean</strong> states positivity results. On each residue class modulo skolemPeriod(k) the sequence is an exponential
            polynomial, and the file states that positivity and ultimate positivity are decidable whenever every class is “tame”. Its parts:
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
            Ouaknine and Worrell showed that deciding positivity at order 6 would compute unknown Diophantine constants. The theorem stops where that known
            obstruction begins; see{' '}
            <Link href="/skolem-problem/positivity" className={LINK}>
              Positivity
            </Link>
            .
          </p>
          <p>
            What is left is for people to do. Sutherland notes that whether the formal statements say what is intended is a separate question from whether the proofs
            compile, and the arguments still have to be read and refereed. The Riemann hypothesis took the same route in November 2026; see{' '}
            <Link href="/riemann-hypothesis/the-state-of-play" className={LINK}>
              The State of Play
            </Link>
            . The other results from the same announcement are discussed in{' '}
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
              From Skolem’s theorem of 1934 to the Lean proof of 2026, dated and sourced. Filter by kind and step through.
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
            For the published methods the obstruction is concrete. At order 5 the hard sequences have two pairs of complex roots on one circle and a smaller real root. The dominant part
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
          <li>Decidable up to order 4 (1984–85; all algebraic sequences, Bacik 2025), in coRP there (SODA 2026). No published method covers order 5.</li>
          <li>Positivity is decidable up to order 5 and for simple sequences up to order 9; at order 6 it is tied to unsolved questions about Diophantine constants.</li>
          <li>Under conjectures the problem is decidable for simple sequences (2022) and for all sequences (July 2026), with very different guarantees.</li>
          <li>
            In December 2026 decidability at every order was proved in Lean, with an explicit bound, and re-checked independently. As of 23 December it had not been
            refereed. The bound is a tower of six 2s, so it settles the problem in principle and never in practice.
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
          in Diophantine Approximation for the effective Roth theorem from the same announcement.
        </p>
      </SummaryCard>
    </SkolemProblemPageLayout>
  );
}
