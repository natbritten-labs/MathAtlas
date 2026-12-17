import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TheoryOfComputationPageLayout } from '@/components/TheoryOfComputation/TheoryOfComputationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { EnumeratorDemo } from '@/components/TheoryOfComputation/BusyBeaver/EnumeratorDemo';
import { ChampionsDemo } from '@/components/TheoryOfComputation/BusyBeaver/ChampionsDemo';
import { DeciderDemo } from '@/components/TheoryOfComputation/BusyBeaver/DeciderDemo';

export const metadata: Metadata = {
  title: 'The Busy Beaver | Theory of Computation | MathAtlas',
  description:
    'Enumerate and run every two- and three-state Turing machine, watch the champions up to BB(5) = 47,176,870 run live, decide halting with a busy beaver value, and see why BB outgrows every computable function and escapes set theory.',
};

const LINK = 'text-module hover:underline';

export default function BusyBeaverPage() {
  return (
    <TheoryOfComputationPageLayout slug="the-busy-beaver">
      <PageHeader title="The Busy Beaver" theme="teal">
        <p>
          Among all Turing machines with n states and two symbols that eventually halt when started on a blank tape, which runs longest? Tibor Radó asked in 1962, in “On
          non-computable functions” (Bell System Technical Journal). The answer, S(n), often written BB(n), is a perfectly definite number for each n, since there are finitely many
          machines. Yet no program computes it, and its values are known only up to five states. This lesson builds the small cases from scratch and runs the champions live.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Every Small Machine"
          theme="teal"
          description={
            <p>
              Enumerate every machine with two or three states and run each from a blank tape. The histogram counts the halting machines by how many steps they take, with the
              longest in amber. Machines that never halt are caught by two tests: an exact repeat of the whole configuration, or a repeat shifted along the tape.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <EnumeratorDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The two-state case closes completely: every machine either halts within 6 steps or is caught repeating. With three states the same tests leave a few dozen machines
          undecided. They do run for ever, but proving it needs arguments that understand what they are doing, such as a counter that keeps growing. Shen Lin and Radó settled three
          states this way in 1965, finding S(3) = 21, and Allen Brady settled four in 1983, finding S(4) = 107. Notice that the page cannot use S(3) = 21 itself to dismiss the
          undecided machines: that would assume what is being proved.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Champions"
          theme="teal"
          description={
            <p>
              The longest-running machine for each number of states, run from a blank tape. Up to four states the whole run fits on screen. The five-state champion takes
              47,176,870 steps, so the page keeps one snapshot of its whole tape every 160,000 steps and stacks them, time running down.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <ChampionsDemo />
        </ClientOnly>
        <Formula>S(1) = 1, &nbsp; S(2) = 6, &nbsp; S(3) = 21, &nbsp; S(4) = 107, &nbsp; S(5) = 47,176,870</Formula>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Heiner Marxen and Jürgen Buntrock found the five-state champion in 1989. Proving nothing beats it took until 2024: the online bbchallenge collaboration announced on 2 July
          2024 that all 181,385,789 five-state machines in its enumeration had been classified, with the proof checked in the Coq proof assistant. It is written up in
          “Determination of the fifth Busy Beaver value” (arXiv:2509.12337, September 2025, revised March 2026). Almost all of the work is proving that machines never halt, with a
          series of ever stronger deciders and, for a handful of stubborn machines, individual proofs. For the champions stepped one at a time, with the Collatz connection, see{' '}
          <ModuleLink href="/collatz-conjecture/collatz-and-the-busy-beaver">Collatz and the Busy Beaver</ModuleLink>.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="A Busy Beaver Value Decides Halting"
          theme="teal"
          description={
            <p>
              Type any machine with up to five states, or draw a random one. Because S(n) is known, the page can decide whether it ever halts: run it S(n) steps. For six states it
              cannot.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <DeciderDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="Radó 1962"
          accent="teal"
          statement="For every computable function f there is an N such that S(n) > f(n) for all n ≥ N. In particular S is not computable."
        >
          <p>
            We may assume f is increasing (replace it by g(n) = f(0) + … + f(n) + n, still computable and at least f). Some Turing machine computes g with c states. For each n,
            build a machine Mₙ that first writes n in binary on the blank tape, which takes about log₂ n states, then computes g(n) with the c states, then counts g(n) down to
            zero, which takes a constant number d of further states and more than g(n) steps. Mₙ has at most k(n) = log₂ n + c + d + 1 states and halts after more than g(n) steps,
            so S(k(n)) &gt; g(n).
          </p>
          <p>
            Since k(n) grows only like log₂ n, there is an N with k(n) ≤ n for all n ≥ N. And S never decreases, because an m-state machine is also an n-state machine for n ≥ m
            (with unused states). So for n ≥ N, S(n) ≥ S(k(n)) &gt; g(n) ≥ f(n). If S were computable, taking f = S would give S(n) &gt; S(n), which is absurd.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The demo shows the other side of the same coin. A program that computed S(n) would decide halting for every machine with n states, by running it S(n) steps, and since
          every program can be turned into a Turing machine, that would solve the halting problem. See{' '}
          <Link href="/theory-of-computation/the-halting-problem" className={LINK}>
            The Halting Problem
          </Link>
          .
        </p>
        <DeepDive title="Six states, and the cryptids" accentColor="teal">
          <p>
            Six states is a different world. In June 2025 a bbchallenge contributor known as mxdys found a six-state machine that halts after more than 2↑↑↑5 steps, a tower of 2s
            whose height is itself a tower of 2s 65,536 high (reported by Scott Aaronson, “BusyBeaver(6) is really quite large”, 28 June 2025). Among the six-state machines still
            undecided are cryptids, machines whose halting is equivalent to an open problem in number theory. The best known, Antihydra, found in June 2024, halts only if a
            Collatz-like sequence ever has more than twice as many odd terms as even ones; see{' '}
            <ModuleLink href="/collatz-conjecture/collatz-and-the-busy-beaver">Collatz and the Busy Beaver</ModuleLink>. The bbchallenge wiki listed 608 six-state holdouts,
            counted up to symmetry, as of 30 October 2026. Settling S(6) would mean settling Antihydra first.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Beyond Proof" theme="teal" />
        <TheoremProof
          kind="Theorem"
          name="after Yedidia and Aaronson 2016"
          accent="teal"
          statement="There is an explicit n such that, if ZFC set theory is consistent, ZFC cannot prove the true value of S(n)."
        >
          <p>
            Build a machine Z with n states that searches through all proofs from the axioms of ZFC, one after another, and halts if it finds a proof of 0 = 1. Z halts exactly
            when ZFC is inconsistent. Suppose ZFC proved S(n) = k for the true value k. Then ZFC could run Z for k steps, see that it has not halted (a finite computation, which ZFC
            can verify), and conclude that it never halts, which is to say that ZFC is consistent. By Gödel’s second incompleteness theorem a consistent ZFC cannot prove its own
            consistency, so it cannot prove S(n) = k.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The whole question is how small n can be. Adam Yedidia and Scott Aaronson built such a machine with 7,910 states in May 2016 (“A relatively small Turing machine whose
          behavior is independent of set theory”, Complex Systems 25). Stefan O’Rear cut it to 1,919 states in September 2016 and later to 748; Johannes Riebel reached 745 in July
          2023; and Rohan Ridenour reached 643 states in July 2024 (as recorded by Pascal Michel’s busy beaver history, retrieved December 2026). The bbchallenge paper on S(5)
          mentions further claims, of 636 and even 432 states, that had not been verified. Nobody knows the true threshold, which could be far smaller. Between 5, where the value is known, and 643, where it provably cannot be proved in ZFC, lies a long stretch of
          values that may be knowable but are certainly very hard. For Gödel’s theorem itself, see <ModuleLink href="/logic/incompleteness">Logic: Incompleteness</ModuleLink>.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>S(n) is the most steps an n-state, two-symbol machine takes from a blank tape before halting: 1, 6, 21, 107 and 47,176,870 for n = 1 to 5, the last proved in 2024.</li>
          <li>Enumerating machines is easy; proving that the others never halt is the hard part, and with three states simple repetition tests already leave machines undecided.</li>
          <li>Knowing S(n) decides halting for n-state machines, so S grows faster than every computable function and cannot itself be computed.</li>
          <li>Some explicit machine, 643 states at most as of 2024, halts if and only if ZFC is inconsistent, so ZFC cannot determine S(643).</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/theory-of-computation/turing-machines" className={LINK}>
            Turing Machines
          </Link>{' '}
          for the machines themselves,{' '}
          <Link href="/theory-of-computation/the-halting-problem" className={LINK}>
            The Halting Problem
          </Link>
          , <ModuleLink href="/collatz-conjecture/collatz-and-the-busy-beaver">Collatz and the Busy Beaver</ModuleLink> for Antihydra, and{' '}
          <ModuleLink href="/logic/incompleteness">Logic: Incompleteness</ModuleLink> for why some true statements cannot be proved.
        </p>
      </SummaryCard>
    </TheoryOfComputationPageLayout>
  );
}
