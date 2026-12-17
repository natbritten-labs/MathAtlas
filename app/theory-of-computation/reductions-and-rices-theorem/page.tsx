import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TheoryOfComputationPageLayout } from '@/components/TheoryOfComputation/TheoryOfComputationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Proof, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { ReductionDemo } from '@/components/TheoryOfComputation/Reductions/ReductionDemo';
import { RiceDemo } from '@/components/TheoryOfComputation/Reductions/RiceDemo';
import { DovetailDemo } from '@/components/TheoryOfComputation/Reductions/DovetailDemo';

export const metadata: Metadata = {
  title: 'Reductions and Rice’s Theorem | Theory of Computation | MathAtlas',
  description:
    'Turn the halting problem into other questions by building the transformed program live, see why every non-trivial question about what a program does is undecidable, and enumerate the halting programs by dovetailing.',
};

const LINK = 'text-module hover:underline';

const CLASSES = [
  { set: 'Programs with at most 10 lines; even numbers; programs that halt within 1,000 steps', kind: 'decidable', how: 'a program answers yes or no for every input' },
  { set: 'Programs that halt on input x; programs that ever print 1', kind: 'semi-decidable, not decidable', how: 'run it: a yes shows up eventually, a no never does' },
  { set: 'Programs that never halt on x', kind: 'co-semi-decidable, not semi-decidable', how: 'its complement is semi-decidable' },
  { set: 'Programs that halt on every input; pairs of programs that agree everywhere', kind: 'neither', how: 'no finite run confirms yes, and none confirms no' },
];

export default function ReductionsPage() {
  return (
    <TheoryOfComputationPageLayout slug="reductions-and-rices-theorem">
      <PageHeader title="Reductions and Rice’s Theorem" theme="teal">
        <p>
          Once one problem is known to be undecidable, others follow without new diagonal arguments. To show a question Q is undecidable, show that a decider for Q could be used to
          decide halting: build, from any program P and input x, a program whose answer to Q is yes exactly when P halts on x. That construction is a reduction, and the page
          builds it in front of you. Taken to its limit it gives Rice’s theorem: no non-trivial question about what programs do can be decided.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Reduce Halting to Anything"
          theme="teal"
          description={
            <p>
              Choose a question and a program P with its input x. The page writes the program Q (violet), which first runs P on x and only then does something that makes the
              answer to your question yes. Run both: Q’s answer tracks whether P halts.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <ReductionDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Each construction is itself a simple, always-halting program: it pastes the text of P and the value of x into a template. If some program D answered “does Q ever print
          1?” for every Q, then running D on the constructed Q would decide whether P halts on x, which{' '}
          <Link href="/theory-of-computation/the-halting-problem" className={LINK}>
            The Halting Problem
          </Link>{' '}
          shows is impossible. The same goes for halting on a blank tape and for program equivalence, the question every compiler writer would like answered: whether an
          optimised program computes the same function as the original.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Every Property of Behaviour"
          theme="teal"
          description={
            <p>
              Pick a property of what a program does, such as computing the doubling function. W is a program with the property. The page builds R = “run P on x, then behave like
              W” and runs R beside W on the inputs 0 to 5. R has the property exactly when P halts on x.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <RiceDemo />
        </ClientOnly>
        <Theorem name="Rice, 1953" accent="teal">
          Let S be a set of partial computable functions that contains some but not all of them. Then there is no algorithm that decides, given a program, whether the function it
          computes is in S.
        </Theorem>
        <Proof accent="teal">
          <p>
            Let ∅ be the function computed by a program that never halts. Suppose first ∅ is not in S, and pick a program W whose function is in S (there is one, since S is not
            empty). Given any P and x, build the program R that on input y first runs P on x and then runs W on y. If P halts on x, R computes the same function as W, which is in
            S. If P does not halt on x, R halts on no input and computes ∅, which is not in S. So a decider for “the function is in S” would decide whether P halts on x.
          </p>
          <p>
            If ∅ is in S, apply the same argument to the complement of S, which contains some but not all functions and does not contain ∅. A decider for S would give one for its
            complement, so neither exists.
          </p>
        </Proof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Henry Gordon Rice proved this in “Classes of recursively enumerable sets and their decision problems” (Transactions of the American Mathematical Society, 1953). The
          theorem is about the function a program computes, not its text: “has fewer than ten lines” or “contains the word print” is decidable by reading the program, and Rice
          says nothing about it. Nor does it forbid tools that answer correctly on many programs and say “don’t know” on the rest, which is what static analysers, type checkers
          and termination provers do.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Listing What You Cannot Decide"
          theme="teal"
          description={
            <p>
              The halting programs cannot be decided, but they can be listed. Run every program a little at a time, admitting a new one at each stage, and list each one the
              moment it halts. Green squares have been listed; orange ones are still running, and most will run for ever.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <DovetailDemo />
        </ClientOnly>
        <Theorem name="Kleene, 1943; Post, 1944" accent="teal">
          A set of natural numbers is decidable if and only if both the set and its complement are recursively enumerable.
        </Theorem>
        <Proof accent="teal">
          <p>
            If the set is decidable, list it by testing 0, 1, 2, … in turn and printing those in the set; list its complement the same way. Conversely, given listings of both, to
            decide whether n is in the set run the two listings side by side, a step of each in turn. Every n is in one or the other, so it appears in one listing after finitely
            many steps, and which one answers the question.
          </p>
        </Proof>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                <th className="py-1 pr-3 font-normal">Set</th>
                <th className="py-1 pr-3 font-normal">Kind</th>
                <th className="py-1 font-normal">Why</th>
              </tr>
            </thead>
            <tbody>
              {CLASSES.map((c) => (
                <tr key={c.kind} className="border-t align-top">
                  <td className="py-1.5 pr-3">{c.set}</td>
                  <td className="py-1.5 pr-3 text-module">{c.kind}</td>
                  <td className="py-1.5 text-muted-foreground">{c.how}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Recursively enumerable, or semi-decidable, means some program lists exactly the members; equivalently, some program halts on exactly the members. Emil Post’s 1944 paper
          “Recursively enumerable sets of positive integers and their decision problems” (Bulletin of the American Mathematical Society) made these sets a subject of their own. The
          halting set is recursively enumerable, as the demo shows, but not decidable, so by the theorem its complement is not recursively enumerable: there is no way to list the
          programs that loop. Questions with a “for every input” in them, such as halting on every input, are worse still; their place on the ladder of difficulty is the subject
          of{' '}
          <Link href="/theory-of-computation/beyond-turing-machines" className={LINK}>
            Beyond Turing Machines
          </Link>
          .
        </p>
        <DeepDive title="Many-one reductions and Post’s problem" accentColor="teal">
          <p>
            The reductions above are many-one reductions: a computable function f with x ∈ A if and only if f(x) ∈ B. If A reduces to B and B is decidable, so is A; read the other
            way, undecidability flows from A to B. The halting set K is complete for the recursively enumerable sets: every such set reduces to it, because membership in any of
            them is the halting of some program.
          </p>
          <p>
            Post asked in 1944 whether every recursively enumerable set is either decidable or as hard as K. Richard Friedberg (1957) and Albert Muchnik (1956) independently showed
            it is not, with the priority method, which builds two sets neither of which can compute the other. The everyday undecidable problems all turn out to be equivalent to K;
            the intermediate sets are constructed for the purpose.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A reduction turns every instance of the halting problem into an instance of another question; if that question were decidable, halting would be too.</li>
          <li>Rice’s theorem (1953): every property of the function a program computes, other than “all” and “none”, is undecidable. Properties of the text are not covered.</li>
          <li>The halting programs can be listed by dovetailing, so the set is semi-decidable; its complement cannot be listed.</li>
          <li>A set is decidable exactly when both it and its complement are recursively enumerable (Post, 1944).</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/theory-of-computation/undecidable-puzzles" className={LINK}>
            Undecidable Puzzles
          </Link>{' '}
          for reductions to tiles, words and equations, <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink> for reductions that also count time,
          and <ModuleLink href="/p-versus-np">P versus NP</ModuleLink>.
        </p>
      </SummaryCard>
    </TheoryOfComputationPageLayout>
  );
}
