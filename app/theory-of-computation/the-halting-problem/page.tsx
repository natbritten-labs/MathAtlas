import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TheoryOfComputationPageLayout } from '@/components/TheoryOfComputation/TheoryOfComputationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Proof, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { DiagonalCheckerDemo } from '@/components/TheoryOfComputation/HaltingProblem/DiagonalCheckerDemo';
import { QuineDemo } from '@/components/TheoryOfComputation/HaltingProblem/QuineDemo';
import { RecursionTheoremDemo } from '@/components/TheoryOfComputation/HaltingProblem/RecursionTheoremDemo';

export const metadata: Metadata = {
  title: 'The Halting Problem | Theory of Computation | MathAtlas',
  description:
    'Pick a halting checker and watch the page build and run the program that defeats it, along the diagonal. Programs that print their own text, and Kleene’s recursion theorem: every program may assume it knows its own source.',
};

const LINK = 'text-module hover:underline';

export default function HaltingProblemPage() {
  return (
    <TheoryOfComputationPageLayout slug="the-halting-problem">
      <PageHeader title="The Halting Problem" theme="teal">
        <p>
          Some programs stop and some run for ever, and often you cannot tell which by looking. It would be enormously useful to have a checker: a program that reads any program
          and its input and says, correctly and in finite time, whether it halts. No such checker exists. The reason is a short argument from Turing’s 1936 paper, a diagonal
          argument, and this page runs it against any checker you choose.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Defeat Any Checker"
          theme="teal"
          description={
            <p>
              The programs are written in a small language with variables, loops and a built-in check(p, x) that asks your chosen checker whether program p halts on input x. Each
              cell of the table is the checker’s claim about a program (row) run on the text of a program (column); green cells are right, rose cells wrong. The yellow diagonal and
              the program D are where every checker fails.
            </p>
          }
        />
        <ClientOnly minHeight={980}>
          <DiagonalCheckerDemo />
        </ClientOnly>
        <Theorem name="Turing, 1936" accent="teal">
          There is no program H that, given any program P and input x, always halts and answers correctly whether P halts on x.
        </Theorem>
        <Proof accent="teal">
          <p>
            Suppose H exists. Build the program D that, on input x, runs H on (x, x) and then does the opposite: if H says x halts on its own text, D loops for ever; if H says it
            loops, D halts. D is an ordinary program, since H always halts.
          </p>
          <p>
            Now run D on its own text. If D halts on D, then H said D loops on D, so H was wrong. If D loops on D, then H said D halts on D, so H was wrong again. Either way H
            answers wrongly about D on D, contradicting the assumption. The argument uses nothing about how H works, which is why the demo can build D the same way for every
            checker.
          </p>
        </Proof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Every checker in the menu is a sensible heuristic, and each is right on most of the table. Running for a while is right whenever the program halts in time; looking for a
          repeated configuration catches simple loops but not a counter that climbs for ever, like P5; reading the code is right for programs without loops. None of them can be
          right on D. The table is Cantor’s diagonal argument with programs as rows: D’s row disagrees with the diagonal in every column, so D is not any row a correct checker
          could have filled in. See <ModuleLink href="/proof-techniques/diagonal-arguments">Proof Techniques: Diagonal Arguments</ModuleLink> and{' '}
          <ModuleLink href="/set-theory/uncountable-sets">Set Theory: Uncountable Sets</ModuleLink>.
        </p>
        <DeepDive title="What Turing actually proved" accentColor="teal">
          <p>
            Turing’s 1936 machines print the digits of a number for ever, and he called a machine “circle-free” if it keeps printing digits. He proved that no machine can decide
            whether a given machine is circle-free, by a diagonal argument over the computable sequences, and deduced that no machine can decide whether a given machine ever
            prints a given symbol. From that he showed Hilbert’s Entscheidungsproblem, the decision problem for first-order logic, unsolvable: a formula can be built from any
            machine that is provable exactly when the machine prints 0. Church had reached the same conclusion months earlier with the λ-calculus. The version above, about halting,
            and the name “halting problem” came later, in the 1950s; Martin Davis’s 1958 book <em>Computability and Unsolvability</em> made it standard.
          </p>
          <p>
            Gödel’s incompleteness theorem of 1931 is a close relative: a consistent, effectively axiomatised theory of arithmetic cannot prove all true statements. One proof
            goes through the halting problem. If such a theory proved every true statement of the form “program P does not halt on x”, then searching through its proofs, in
            parallel with running P, would decide halting. See <ModuleLink href="/logic/incompleteness">Logic: Gödel &amp; Incompleteness</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="A Program That Prints Itself"
          theme="teal"
          description={
            <p>
              D needed to be run on its own text. Can a program get hold of its own text without being given it? Yes: here is one that prints itself exactly. Edit it, or try the
              near misses, and the page compares the output with the source character by character.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <QuineDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          A self-printing program is called a quine, after the philosopher W. V. O. Quine, a name Douglas Hofstadter gave in <em>Gödel, Escher, Bach</em> (1979). Quine studied
          the self-reference of “‘Yields falsehood when preceded by its quotation’ yields falsehood when preceded by its quotation”, which works the same way: a phrase used
          twice, once quoted and once not. The program stores half of itself in a string s and prints s twice, once quoted to rebuild the line that defines s, once as code.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Every Program Can Know Itself"
          theme="teal"
          description={
            <p>
              The quine trick is general. Write any body that refers to a variable me, and the page adds two lines that set me to the text of the whole program. Try “Defy the
              checker”: a program that asks the checker about itself and does the opposite, the halting argument with no diagonal input.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <RecursionTheoremDemo />
        </ClientOnly>
        <Theorem name="Kleene’s recursion theorem, 1938" accent="teal">
          For every computable transformation F of programs there is a program e such that e and F(e) compute the same function. Equivalently, any program may be written as if
          it had access to its own text.
        </Theorem>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Stephen Kleene proved it in “On notation for ordinal numbers” (Journal of Symbolic Logic, 1938). The demo is the proof made concrete: F is “put this body after a
          definition of me”, and the fixed point is the two-line wrapper that makes me equal the whole program. It gives the halting theorem a second proof, as the last preset
          shows, and it is why self-reference cannot be designed out of a programming language: it is there as soon as programs can handle text.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>No program decides, for every program and input, whether it halts. Any proposed checker is wrong about the program that asks it about itself and does the opposite.</li>
          <li>The argument is Cantor’s diagonal with programs as rows; it does not depend on how the checker works, only on the checker being a program.</li>
          <li>Heuristics, such as running for a while or spotting repeated states, are right on many programs, and each one is wrong on infinitely many.</li>
          <li>Quines print their own text, and Kleene’s recursion theorem says any program may use its own text: self-reference is built into computation.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/theory-of-computation/reductions-and-rices-theorem" className={LINK}>
            Reductions and Rice’s Theorem
          </Link>{' '}
          for the many problems that inherit undecidability, <Link href="/theory-of-computation/the-busy-beaver" className={LINK}>The Busy Beaver</Link>,{' '}
          <ModuleLink href="/logic/incompleteness">Logic: Gödel &amp; Incompleteness</ModuleLink>, and{' '}
          <ModuleLink href="/proof-techniques/diagonal-arguments">Proof Techniques: Diagonal Arguments</ModuleLink>.
        </p>
      </SummaryCard>
    </TheoryOfComputationPageLayout>
  );
}
