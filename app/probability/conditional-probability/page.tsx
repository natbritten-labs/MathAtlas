import React from 'react';
import Link from 'next/link';
import { ProbabilityPageLayout } from '@/components/Probability/ProbabilityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { ConditionDemo } from '@/components/Probability/Conditional/ConditionDemo';
import { MontyHallDemo } from '@/components/Probability/Conditional/MontyHallDemo';
import { TwoChildrenDemo } from '@/components/Probability/Conditional/TwoChildrenDemo';

const LINK = 'text-module hover:underline';

export default function ConditionalProbabilityPage() {
  return (
    <ProbabilityPageLayout slug="conditional-probability">
      <PageHeader title="Conditional Probability" theme="amber">
        <p>
          New information changes probabilities. Learning that a die shows an even number makes a six more likely and a five impossible. Conditioning is the rule for
          that change, and it is simple: throw away the outcomes that cannot have happened and rescale what is left. The famous puzzles go wrong not in that rule but
          in the step before it, deciding what exactly you have learned.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Shrinking the Sample Space"
          theme="amber"
          description={
            <p>
              Choose a condition A and an event B for two dice. Given A, only A’s outcomes remain, and B’s probability becomes the share of them that are also in B.
              The tree splits the same 36 outcomes first by A and then by B.
            </p>
          }
        />
        <ClientOnly minHeight={680}>
          <ConditionDemo />
        </ClientOnly>
        <Theorem kind="Definition" name="conditional probability" accent="amber">
          For an event A with P(A) &gt; 0, the probability of B given A is P(B | A) = P(A and B) / P(A). Equivalently, P(A and B) = P(A) · P(B | A), the
          multiplication rule read along a branch of a tree.
        </Theorem>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Monty Hall"
          theme="amber"
          description={
            <p>
              A car is behind one of three doors and goats are behind the others. You pick a door. The host, who knows where the car is, opens another door to show a
              goat, and offers you a switch. Should you take it? Play a few rounds, then simulate thousands, and then change the host.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <MontyHallDemo />
        </ClientOnly>
        <Formula>P(car behind your door | host shows a goat) = 1/3, &nbsp; P(car behind the other closed door | host shows a goat) = 2/3</Formula>
        <DeepDive title="Why so many people got it wrong, and why the host matters" accentColor="amber">
          <p>
            Steve Selvin posed and solved the problem in two letters to <em>The American Statistician</em> in 1975, the second of which named it after Monty Hall, host
            of the television game show <em>Let’s Make a Deal</em>. It became famous in September 1990, when Marilyn vos Savant answered a reader’s version in her
            “Ask Marilyn” column in <em>Parade</em> magazine: switch, and win two times in three. Thousands of readers, many with doctorates, wrote to say she was wrong.
          </p>
          <p>
            The common argument is that two doors remain, so each must be 1/2. But the host’s action is not random. With the classic host, the door you picked had a
            1/3 chance before he acted, and his action, which he could always perform whatever was behind your door, gives no information about it. So it stays 1/3, and
            the remaining 2/3 sits on the one other closed door.
          </p>
          <p>
            Change the host and the answer changes. A host who opens doors at random, and might have revealed the car, gives you evidence when he does not: both closed
            doors become equally likely. A host who only offers a switch when you have the car makes switching always wrong. The question as printed in vos Savant’s
            column did not say that the host always opens a door and always offers a switch, and the answer depends on it.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Two Children"
          theme="amber"
          description={
            <p>
              A family has two children and you learn that one is a boy. What is the chance that both are? It depends on how you found out. Change the way you learned
              about the boy and watch the shading move.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <TwoChildrenDemo />
        </ClientOnly>
        <DeepDive title="Stating the puzzle carefully" accentColor="amber">
          <p>
            Martin Gardner put the puzzle in his <em>Scientific American</em> column in 1959 and gave the answer 1/3 for “at least one is a boy”. He later accepted that
            the wording was ambiguous, because the answer depends on the procedure that produced the information. If the information came from asking “is at least one a
            boy?”, three equally likely families answer yes and only one has two boys: 1/3. If you happened to meet one child and it was a boy, a two-boy family is twice
            as likely to have produced that meeting, and the answer is 1/2.
          </p>
          <p>
            The Tuesday version shows how much an irrelevant-sounding detail can matter. A family with two boys has two chances of having a boy born on a Tuesday, so
            conditioning on that detail tilts the count back towards two boys: 13/27, close to 1/2. The general lesson is to condition on what was observed, including how
            it came to be observed. The same lesson drives{' '}
            <Link href="/probability/bayes-theorem" className={LINK}>
              Bayes’ Theorem
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Conditioning on A keeps only A’s outcomes: P(B | A) = P(A and B)/P(A).</li>
          <li>Multiply along a tree: P(A and B) = P(A) · P(B | A).</li>
          <li>With a host who knows and always shows a goat, switching wins 2/3. With a host who opens doors at random, it wins 1/2.</li>
          <li>“At least one boy” gives 1/3 only if that is what you asked; meeting a boy gives 1/2, and a boy born on a Tuesday gives 13/27.</li>
          <li>Always ask how the information was produced.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/probability/independence" className={LINK}>
            Independence
          </Link>{' '}
          for when information changes nothing, and{' '}
          <Link href="/probability/paradoxes-and-pitfalls" className={LINK}>
            Paradoxes and Pitfalls
          </Link>{' '}
          for more traps of the same kind.
        </p>
      </SummaryCard>
    </ProbabilityPageLayout>
  );
}
