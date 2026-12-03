import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TheLine } from '@/components/Economics/BubblesAndPanics/Cascades/TheLine';
import { ManyLines } from '@/components/Economics/BubblesAndPanics/Cascades/ManyLines';
import { WrongHerdOdds } from '@/components/Economics/BubblesAndPanics/Cascades/WrongHerdOdds';

export const metadata: Metadata = {
  title: 'Information Cascades | Bubbles and Panics | Economics Atlas',
  description:
    'People deciding in turn, each with a private clue and everyone else’s choices to go on. Watch a cascade lock in, break it with public information, and see how often whole crowds herd on the wrong answer.',
};

export default function InformationCascadesPage() {
  return (
    <EconomicsPageLayout moduleId="bubbles-and-panics" slug="information-cascades">
      <PageHeader title="Information Cascades" theme="rose">
        <p>
          Two restaurants sit side by side. One is busy and one is empty, so you go to the busy one. That is sensible: the
          diners inside presumably know something. But perhaps they chose it only because it was busy when they arrived, and
          the first two customers picked it on a whim. When people learn from each other’s actions, a crowd can become
          confident about something that rests on almost nothing. Economists call this an information cascade.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Line"
          theme="rose"
          description={
            <p>
              An urn holds mostly cyan or mostly pink balls. Each person draws one in private and announces a guess. Press Play
              and watch the public belief bar; when it crosses a dashed mark, the cascade locks in. Then press “Release public
              information,” or “Find a wrong herd” and try to rescue it.
            </p>
          }
        />
        <TheLine />
        <DeepDive title="Rational Herding" accentColor="rose">
          <p>
            Sushil Bikhchandani, David Hirshleifer and Ivo Welch published the model in 1992, the same year Abhijit Banerjee
            published a closely related one built on the restaurant story. Nobody in it is foolish. Each person uses Bayes’
            rule on everything they know.
          </p>
          <p>
            The first person follows their own ball. So does the second, and anyone who hears the first two guesses learns both
            balls. If those agree, the third person faces two balls’ worth of evidence against their one, and guesses with the
            crowd even if their own ball disagrees. But then the third guess reveals nothing about the third ball, nor does the
            fourth, or any after. Everyone from here copies, and the public belief stops moving. With signals of any fixed
            accuracy, this happens as soon as the guesses on one side lead by two.
          </p>
          <p>
            Cascades are fragile because they rest on so little. A long line of identical choices looks like overwhelming
            evidence, yet it contains only the two or three signals revealed before copying began. A single credible public
            report, or one person with much better information, can tip the belief back and start the learning again, or flip
            the whole crowd to the other side. Bikhchandani, Hirshleifer and Welch used this to explain why fashions, fads and
            even medical practices can be both uniform and suddenly changeable.
          </p>
          <p>
            Lisa Anderson and Charles Holt ran the urn game with real people in 1997, and cascades formed in most of the
            sequences where the theory said they could, including some on the wrong urn.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Forty Lines at Once"
          theme="rose"
          description={
            <p>
              Every urn here is mostly cyan. Forty separate lines fill in side by side. Bright squares still reveal a private
              ball; faded ones are copies. Press Play and count how many lines herd on pink, then change the accuracy of the
              balls.
            </p>
          }
        />
        <ManyLines />
        <DeepDive title="Why Long Lines Don’t Help" accentColor="rose">
          <p>
            You might expect a longer line to get the answer right more often, since more people bring more information. It
            does not. Once a cascade starts, later people add nothing, so a line of thirty is no wiser than a line of four. The
            chance of ending in the wrong cascade is fixed from the start, at (1 − q)² ÷ (q² + (1 − q)²) with the tie rule used
            here.
          </p>
          <p>
            This is an externality. When you follow your own signal against the crowd, you risk a worse choice, but you
            also tell everyone after you something. Nobody is paid for that, so too little of it happens. Anything that
            encourages people to reveal what they know, such as reviews written before seeing others’ ratings, or independent
            votes counted together, helps the crowd more than it helps the individual.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Odds of a Wrong Herd"
          theme="rose"
          description={
            <p>
              The rose curve is the exact chance of a wrong cascade at each signal accuracy; the circles are simulations; the
              dashed line is a majority vote of twenty people’s signals. Drag across the chart, and watch the bars on the right
              show how quickly lines lock in.
            </p>
          }
        />
        <WrongHerdOdds />
        <DeepDive title="Information Thrown Away" accentColor="rose">
          <p>
            The gap between the two curves is information wasted. With signals that are right 70% of the time, a majority vote
            of twenty people’s private signals is wrong only about 3% of the time. In a cascade, the same twenty people end up
            wrong about 16% of the time, because only the first few signals ever count.
          </p>
          <p>
            Cascades in this simple form need signals of bounded strength. Lones Smith and Peter Sørensen showed in 2000 that if
            some people can occasionally receive very strong private evidence, a herd on the wrong answer is eventually
            overturned, though it can take a very long time. In practice, the lesson holds: when people can see what others do
            but not why, crowds can be uniform, confident and wrong, and a little public information can be worth a great deal.
          </p>
          <p>
            See also: <Link href="/probability/bayes-theorem" className="text-module hover:underline">Bayes’ Theorem</Link> in the
            Probability module, for the updating every person in the line does.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>When people see others’ choices but not their reasons, it can be rational to ignore your own information and copy.</li>
          <li>Once the public evidence outweighs any single private signal, everyone copies and the crowd stops learning: a cascade.</li>
          <li>Cascades start early, after an imbalance of just two choices, and a long line adds no information.</li>
          <li>A sizeable share of cascades lock onto the wrong answer, far more often than a vote pooling the same signals would.</li>
          <li>Because cascades rest on little information, they are fragile: a small public signal can break or reverse them.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
