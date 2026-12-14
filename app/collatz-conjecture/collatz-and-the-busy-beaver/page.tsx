import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CollatzConjecturePageLayout } from '@/components/CollatzConjecture/CollatzConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { TagSystemDemo } from '@/components/CollatzConjecture/BusyBeaver/TagSystemDemo';
import { TuringMachineDemo } from '@/components/CollatzConjecture/BusyBeaver/TuringMachineDemo';
import { AntihydraDemo } from '@/components/CollatzConjecture/BusyBeaver/AntihydraDemo';

export const metadata: Metadata = {
  title: 'Collatz and the Busy Beaver | The Collatz Conjecture | MathAtlas',
  description:
    'De Mol’s three-letter tag system that computes the Collatz function, the busy beaver champions run live up to BB(5) = 47,176,870, and Antihydra, a six-state Turing machine whose halting is a Collatz-like open problem, run on its real tape and as a rule.',
};

const LINK = 'text-module hover:underline';

export default function BusyBeaverPage() {
  return (
    <CollatzConjecturePageLayout slug="collatz-and-the-busy-beaver">
      <PageHeader title="Collatz and the Busy Beaver" theme="blue">
        <p>
          The simplest machines that compute already contain the Collatz problem. A tag system with three letters and three rules computes the Collatz function. The
          search for the busy beavers, the longest-running small Turing machines that halt, settled five states in 2024, and at six states it hit machines whose
          behaviour is a Collatz-like question nobody can answer. The demos run all of these, from the tag system’s word to a six-state machine’s tape.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="A Tag System That Computes Collatz"
          theme="blue"
          description={
            <p>
              Start with n copies of the letter a. Read the first letter, append its rule (a → bc, b → a, c → aaa) and delete the first two letters. Every time the word is all
              a’s again, its length is the next value of the shortcut Collatz map, checked here against the formula.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <TagSystemDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="De Mol, Theoretical Computer Science 390 (2008)"
          accent="blue"
          statement={
            <>
              For n ≥ 2, the 2-tag system a → bc, b → a, c → aaa turns the word aⁿ into a<sup>T(n)</sup>, with no all-a word in between, where T(n) = n/2 for even n and
              (3n + 1)/2 for odd n.
            </>
          }
        >
          <p>
            <em>n = 2m.</em> The letters read are those in positions 0, 2, 4, …, all a’s, so after m steps the a’s are gone and the appended words make (bc)<sup>m</sup>. The
            letters now read are the b’s, each appending a, so after m more steps the word is a<sup>m</sup>, and m = T(n).
          </p>
          <p>
            <em>n = 2m + 1.</em> After m steps the word is a(bc)<sup>m</sup>. Reading that a appends bc and deletes ab, leaving c(bc)<sup>m</sup>, of odd length 2m + 1.
            Its letters in even positions are m + 1 copies of c. Reading them deletes the 2m + 1 old letters and the first appended a, and appends 3(m + 1) a’s, leaving
            a<sup>3m+2</sup>. And 3m + 2 = (3n + 1)/2 = T(n). In both cases b or c is present until the last step, so no all-a word appears in between.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          So the Collatz conjecture says exactly that this tag system, started from any aⁿ, reaches the single letter a, where it halts. Liesbeth De Mol published the system
          in 2008; it is Theorem 2.1 of her paper, as quoted by Jeffrey Lagarias in his 2010 overview of the problem.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Busy Beaver Champions"
          theme="blue"
          description={
            <p>
              A busy beaver is the longest-running Turing machine with a given number of states that eventually halts, started on a blank tape. Run the champions for two to
              five states: the small ones as a space-time diagram, one row per step; the five-state champion for all of its 47,176,870 steps.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <TuringMachineDemo />
        </ClientOnly>
        <Formula>BB(1) = 1, &nbsp; BB(2) = 6, &nbsp; BB(3) = 21, &nbsp; BB(4) = 107, &nbsp; BB(5) = 47,176,870</Formula>
        <DeepDive title="From Radó to bbchallenge" accentColor="blue">
          <p>
            Tibor Radó defined the busy beaver function in “On non-computable functions” (Bell System Technical Journal, 1962). It is not computable: a program that computed
            BB(n) would solve the halting problem, by running any n-state machine for BB(n) steps and declaring it non-halting if it had not stopped. Shen Lin and Radó
            settled three states in 1965, and Allen Brady settled four in 1983, with the 107-step champion run above.
          </p>
          <p>
            Heiner Marxen and Jürgen Buntrock found the five-state champion in 1989: 47,176,870 steps, leaving 4,098 ones. Proving that no five-state machine that halts runs
            longer took until 2024, when the online bbchallenge collaboration announced on 2 July that every one of the five-state machines had been classified. The proof,
            mostly the work of showing that the remaining machines never halt, was checked in the Coq proof assistant (now called Rocq), and is written up in
            “Determination of the fifth Busy Beaver value” (arXiv:2509.12337, September 2025).
          </p>
          <p>
            Busy beavers are one of the cleanest windows onto undecidability: see{' '}
            <ModuleLink href="/p-versus-np/what-is-a-computation">P versus NP: What Is a Computation?</ModuleLink> for Turing machines, and{' '}
            <ModuleLink href="/logic/incompleteness">Logic: Incompleteness</ModuleLink> for why some halting questions cannot be settled by any fixed set of axioms.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Antihydra"
          theme="blue"
          description={
            <p>
              Antihydra is a six-state machine found in the search for BB(6). Run the real machine from a blank tape, then iterate the rule it follows, b ↦ ⌊3b/2⌋ + 2 with a
              counter, as far as you like. It halts only if the counter, which gains 2 at each even b and loses 1 at each odd b, is ever 0 when b is odd.
            </p>
          }
        />
        <ClientOnly minHeight={820}>
          <AntihydraDemo />
        </ClientOnly>
        <Formula>
          A(a, 2k) → A(a + 2, 3k + 2), &nbsp; A(a + 1, 2k + 1) → A(a, 3k + 3), &nbsp; A(0, 2k + 1) → halt
        </Formula>
        <DeepDive title="Cryptids" accentColor="blue">
          <p>
            Antihydra’s behaviour was first reported in the bbchallenge community on 28 June 2024, and its high-level rule found soon after; its name comes from Hydra, a
            two-state, five-symbol machine with similar rules. Write A(a, b) for the tape 1<sup>a</sup> 0 1<sup>b</sup> with the head at the right end in state E. From a blank
            tape the machine reaches A(0, 4) after 11 steps and then follows the rules above, each taking roughly ¾b² steps. Whether it ever halts is exactly the question of
            whether the sequence 4, 8, 14, 23, 36, … produced by b ↦ ⌊3b/2⌋ + 2 ever has more than twice as many odd terms as even ones, at some point along the way.
          </p>
          <p>
            Machines like this, whose halting is equivalent to an open Collatz-like problem, are called cryptids. Antihydra was among the BB(6) holdouts, so BB(6) cannot be
            determined without answering it. The parity of ⌊3b/2⌋ + 2 behaves like a fair coin, so a random-walk heuristic says the counter drifts up and the chance of a
            halt is astronomically small. Nobody knows how to prove anything of the kind about the parities of such a sequence, and Conway’s work shows that
            Collatz-like rules can encode any computation, so no general method can exist; see{' '}
            <Link href="/collatz-conjecture/fractran-and-undecidability" className={LINK}>
              FRACTRAN and Undecidability
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>De Mol’s 2-tag system a → bc, b → a, c → aaa turns aⁿ into a<sup>T(n)</sup>: the Collatz conjecture is a halting question for one tiny tag system.</li>
          <li>The busy beaver values are BB(2) = 6, BB(3) = 21, BB(4) = 107 and BB(5) = 47,176,870, the last proved in 2024 by bbchallenge with a Coq-checked proof.</li>
          <li>BB(n) is not computable; knowing it would solve the halting problem for n-state machines.</li>
          <li>Antihydra, a six-state machine, halts exactly when a ⌊3b/2⌋ + 2 iteration has a long excess of odd values. That is open, so BB(6) is out of reach for now.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/collatz-conjecture/fractran-and-undecidability" className={LINK}>
            FRACTRAN and Undecidability
          </Link>{' '}
          for Conway’s generalised Collatz maps that compute anything,{' '}
          <Link href="/collatz-conjecture/where-it-stands" className={LINK}>
            Where It Stands
          </Link>{' '}
          for the status of each question, and <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink>,{' '}
          <ModuleLink href="/p-versus-np/what-is-a-computation">P versus NP: What Is a Computation?</ModuleLink> and <ModuleLink href="/logic">Logic</ModuleLink> for
          machines, halting and undecidability.
        </p>
      </SummaryCard>
    </CollatzConjecturePageLayout>
  );
}
