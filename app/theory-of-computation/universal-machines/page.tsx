import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TheoryOfComputationPageLayout } from '@/components/TheoryOfComputation/TheoryOfComputationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Proof, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { DescriptionNumberDemo } from '@/components/TheoryOfComputation/UniversalMachines/DescriptionNumberDemo';
import { UniversalMachineDemo } from '@/components/TheoryOfComputation/UniversalMachines/UniversalMachineDemo';
import { SmallUniversalDemo } from '@/components/TheoryOfComputation/UniversalMachines/SmallUniversalDemo';
import { UNIVERSAL_TM } from '@/lib/computation/universal';

export const metadata: Metadata = {
  title: 'Universal Machines | Theory of Computation | MathAtlas',
  description:
    'Machines are data. Encode a Turing machine as Turing’s own description number and decode it back, run a real universal machine that reads its program from the tape, and meet the smallest universal machines known, including Wolfram’s 2,3 machine.',
};

const LINK = 'text-module hover:underline';

export default function UniversalMachinesPage() {
  return (
    <TheoryOfComputationPageLayout slug="universal-machines">
      <PageHeader title="Universal Machines" theme="teal">
        <p>
          A Turing machine is a finite table of rules, and a finite table can be written down as a string of symbols, or as a number. Turing saw in 1936 that this makes machines
          into data that other machines can read, and he built one machine that could read any other’s description from its tape and do what it would do. That universal machine
          is the idea behind every stored-program computer: the hardware stays fixed and the program is something it reads.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Machines as Numbers"
          theme="teal"
          description={
            <p>
              Turing’s encoding turns each rule into letters, and the letters into digits. Pick a machine to see its description number, with one instruction per colour, or edit
              the number on the right and see which machine it describes.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <DescriptionNumberDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          In section 5 of “On computable numbers” the instruction “in state qᵢ reading symbol Sⱼ, write Sₖ, move, and go to state qₗ” is written D followed by i A’s, D followed by
          j C’s, D followed by k C’s, then L, R or N, then D and l A’s, and a semicolon ends each instruction. Replacing A, C, D, L, R, N and the semicolon by the digits 1 to 7
          gives the description number. Turing’s first example, which prints 0 1 0 1 … for ever, gets the 47-digit number shown. Since machines can be listed by their numbers,
          there are only countably many of them, while there are uncountably many real numbers and uncountably many functions from numbers to numbers: almost all are not
          computable. See <ModuleLink href="/set-theory/uncountable-sets">Set Theory: Uncountable Sets</ModuleLink>.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="One Machine Runs Them All"
          theme="teal"
          description={
            <p>
              A real universal machine: a fixed three-tape machine with {UNIVERSAL_TM.split('\n').filter((l) => / -> /.test(l)).length} rules. Tape 1 (violet) holds the program,
              tape 2 (sky blue) is the tape of the machine being simulated, tape 3 (teal) its state. The bottom tape is the same machine run directly, for comparison. Step it, or
              run the busy beaver champions to the end.
            </p>
          }
        />
        <ClientOnly minHeight={860}>
          <UniversalMachineDemo />
        </ClientOnly>
        <Theorem name="Turing, 1936" accent="teal">
          There is a Turing machine U such that for every machine M and every input w, U started on the description of M followed by w halts if and only if M halts on w, and then
          leaves the same output.
        </Theorem>
        <Proof accent="teal">
          <p>
            U keeps three things: the description of M, which it never changes; M’s tape; and M’s current state, written as a number. A step of M is one round of U: look up, in
            the description, the instruction for the current state and the symbol under M’s head (a search through a finite string); write that instruction’s symbol on M’s tape,
            move M’s head, and overwrite the state with the instruction’s next state. Each of these is a finite search or copy that a Turing machine can do with a fixed set of
            rules, whatever M is. U halts when the description has no instruction for the current state and symbol, exactly when M would. The demo’s machine does this for every
            machine with two symbols; more symbols only lengthen the codes. By the one-tape simulation in{' '}
            <Link href="/theory-of-computation/turing-machines" className={LINK}>
              Turing Machines
            </Link>
            , three tapes can become one.
          </p>
        </Proof>
        <DeepDive title={`The universal machine’s rules`} accentColor="teal">
          <p>
            Each rule reads three symbols, one per tape, and writes three; * reads anything and writes nothing new. Moves are L, R or S (stay), one per tape. The machine in the
            demo is exactly this text, run by the same simulator as every other machine on the page.
          </p>
          <pre className="overflow-x-auto rounded bg-muted/40 p-3 text-xs leading-relaxed">{UNIVERSAL_TM}</pre>
        </DeepDive>
        <DeepDive title="The stored-program computer" accentColor="teal">
          <p>
            Early electronic machines were set up for each problem by hand: ENIAC, completed in 1945, was programmed by moving cables and switches. In his “First Draft of a Report
            on the EDVAC”, dated 30 June 1945, John von Neumann described a machine that keeps its instructions in the same memory as its data, so that a program is just numbers
            the machine reads. Turing’s own design, the Automatic Computing Engine, was set out in his report “Proposed Electronic Calculator”, written in late 1945 and presented to
            the National Physical Laboratory’s executive committee in February 1946. Both are universal machines in Turing’s sense, with finite memory in place of an endless tape.
          </p>
          <p>
            How much von Neumann drew on Turing’s 1936 paper is debated by historians; Turing was at Princeton in 1936–38, where von Neumann offered him a post, and von Neumann’s colleague Stanley Frankel later recalled von Neumann urging Turing’s paper on him. What is not in doubt
            is the shape of the idea: one fixed machine, programs as data, and a single mechanism able to do anything mechanical given the right description.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="How Small Can a Universal Machine Be?"
          theme="teal"
          description={
            <p>
              The machine above was built for clarity. Others have been built for size. Each dot is a published universal machine, by its number of states and symbols: amber for
              standard machines, violet for weakly universal ones. Below, Wolfram’s 2,3 machine runs from a blank tape.
            </p>
          }
        />
        <ClientOnly minHeight={980}>
          <SmallUniversalDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Marvin Minsky’s 7-state, 4-symbol machine of 1962 simulates 2-tag systems, which he and John Cocke showed universal; Yurii Rogozhin’s 1996 paper “Small universal Turing
          machines” gave machines with (24, 2), (10, 3), (7, 4), (5, 5), (4, 6), (3, 10) and (2, 18) states and symbols; Turlough Neary and Damien Woods reduced several of these in
          2009, to (15, 2), (9, 3), (6, 4) and (5, 5). Below the curve, the halting problem is decidable: no machine with one state, or with 2 states and 2 symbols, or 3 states and
          2 symbols, is universal. The region between is open, and full of machines whose behaviour nobody can predict; see{' '}
          <Link href="/theory-of-computation/the-busy-beaver" className={LINK}>
            The Busy Beaver
          </Link>{' '}
          and{' '}
          <Link href="/theory-of-computation/tiny-universal-systems" className={LINK}>
            Tiny Universal Systems
          </Link>
          .
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The (2, 3) case is special. The standard definition asks a universal machine to start from a finite input on a blank tape. Alex Smith’s 2007 proof for Wolfram’s 2,3
          machine starts it on an infinite tape that is not periodic, though it is produced by a simple process that is not itself universal, and the machine never halts: it signals
          its answers in other ways. Whether that counts as universality was argued on the Foundations of Mathematics mailing list in late 2007, and the prize committee’s Martin
          Davis noted that the committee had not itself checked the proof before it was announced. Smith’s proof, “Universality of Wolfram’s 2, 3 Turing Machine”, was published in
          Complex Systems in 2020. Under the stricter, standard rules no 2-state, 3-symbol universal machine is known; Liudmila Pavlotskaya claimed in 1973, without publishing a proof, that none exists.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A machine’s rule table is a finite string, so machines can be numbered: Turing’s description numbers. There are countably many machines.</li>
          <li>A universal machine reads another machine’s description from its tape and carries out its steps; the demo’s three-tape universal machine has a fixed set of rules.</li>
          <li>Simulation costs a factor that depends only on the size of the simulated machine. Programs as data is the logical core of the stored-program computer.</li>
          <li>Universal machines can be tiny, down to (15, 2), (9, 3), (6, 4) and (5, 5) states and symbols; with infinite non-blank tapes, Wolfram’s 2,3 machine.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/theory-of-computation/the-halting-problem" className={LINK}>
            The Halting Problem
          </Link>{' '}
          for what a universal machine cannot do, <ModuleLink href="/fractals/cellular-automata">Fractals: Cellular Automata</ModuleLink>,{' '}
          <ModuleLink href="/collatz-conjecture/fractran-and-undecidability">Collatz Conjecture: FRACTRAN and Undecidability</ModuleLink>,{' '}
          <ModuleLink href="/how-computers-work/a-working-cpu">How Computers Work: A Working CPU</ModuleLink> for a stored-program machine built from gates, and{' '}
          <ModuleLink href="/algorithms">Algorithms</ModuleLink>.
        </p>
      </SummaryCard>
    </TheoryOfComputationPageLayout>
  );
}
