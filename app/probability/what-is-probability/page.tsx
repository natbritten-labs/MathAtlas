import React from 'react';
import Link from 'next/link';
import { ProbabilityPageLayout } from '@/components/Probability/ProbabilityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { FrequencyDemo } from '@/components/Probability/WhatIsProbability/FrequencyDemo';
import { SampleSpaceDemo } from '@/components/Probability/WhatIsProbability/SampleSpaceDemo';
import { EquallyLikelyDemo } from '@/components/Probability/WhatIsProbability/EquallyLikelyDemo';

const LINK = 'text-module hover:underline';

export default function WhatIsProbabilityPage() {
  return (
    <ProbabilityPageLayout slug="what-is-probability">
      <PageHeader title="What Is Probability?" theme="amber">
        <p>
          A weather forecast says 30% chance of rain. A die lands on six one time in six. A doctor says a treatment works for most patients. Each sentence puts a number
          on something uncertain, but what is the number about? One answer is long-run frequency: what share of many repeats turns out a certain way. Another is
          degree of belief: how confident you should be, given what you know. The rules for calculating are the same either way, and the demos start with the one
          you can watch.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Frequencies Settle"
          theme="amber"
          description={
            <p>
              Toss a coin ten times and you may well see seven heads. Toss it ten thousand times and the share of heads will be very close to a half. Roll anything you
              like, as often as you like, and watch the shares close in on the probabilities.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <FrequencyDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The gap does not shrink steadily. It wanders, and only its typical size falls, like one over the square root of the number of rolls. That is the law of large
          numbers, which has its own lesson:{' '}
          <Link href="/probability/law-of-large-numbers" className={LINK}>
            The Law of Large Numbers
          </Link>
          .
        </p>
        <DeepDive title="Frequencies and beliefs" accentColor="amber">
          <p>
            John Venn’s <em>The Logic of Chance</em> (1866) defined the probability of an event as the limit of its relative frequency in an endless series of trials,
            and Richard von Mises built a fuller theory on that idea in the 1920s. It fits dice and coins well, and fits poorly the question “will it rain tomorrow?”,
            which happens only once.
          </p>
          <p>
            Frank Ramsey (“Truth and Probability”, 1926) and Bruno de Finetti in the 1930s took probability to be a degree of belief, measured by the bets you would
            accept. They showed that if your degrees of belief break the usual rules, someone can offer you a set of bets you consider fair that loses money whatever
            happens. So coherent beliefs obey the same rules as frequencies. The rules themselves are set out in{' '}
            <Link href="/probability/what-probability-is-made-of" className={LINK}>
              What Probability Is Made Of
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Outcomes and Events"
          theme="amber"
          description={
            <p>
              A sample space lists everything that can happen. For two dice it has 36 outcomes, one for each ordered pair. An event is any set of outcomes, such as
              “the sum is 7”. Pick an event or tap squares to make your own, then roll.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <SampleSpaceDemo />
        </ClientOnly>
        <Theorem kind="Definition" name="equally likely outcomes" accent="amber">
          If a sample space has N equally likely outcomes and an event contains k of them, the probability of the event is k/N.
        </Theorem>
        <Formula>P(sum is 7) = 6/36 = 1/6, &nbsp; P(at least one 6) = 11/36 = 1 − (5/6)²</Formula>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="When Outcomes Are Not Equally Likely"
          theme="amber"
          description={
            <p>
              Counting only works if the outcomes really are equally likely, and it is easy to list outcomes that are not. Each question below is answered with two lists.
              Run the experiment and see which one reality agrees with.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <EquallyLikelyDemo />
        </ClientOnly>
        <DeepDive title="d’Alembert’s coins" accentColor="amber">
          <p>
            In 1754 Jean le Rond d’Alembert, one of the editors of the Encyclopédie, argued in its article “Croix ou pile” that the chance of at least one head in two
            tosses is 2/3. His reasoning: if the first toss is heads the game is over, so the outcomes are H, TH and TT, and two of the three win. The flaw is that H is
            not as likely as TH. Toss the second coin anyway and H splits into HH and HT, giving four equally likely outcomes and the answer 3/4.
          </p>
          <p>
            The same mistake turns up whenever outcomes are grouped: the eleven possible sums of two dice are not equally likely, and neither are “two boys, two girls,
            one of each”. When there is no natural list of equally likely outcomes at all, as with a bent coin or a thumbtack, probabilities have to come from
            frequencies or from a model. For more on counting, see{' '}
            <Link href="/probability/counting" className={LINK}>
              Counting
            </Link>{' '}
            and <ModuleLink href="/combinatorics">Combinatorics</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>A probability can be read as a long-run frequency or as a degree of belief. Both obey the same rules.</li>
          <li>Frequencies settle on probabilities, with a typical gap that shrinks like 1/√n.</li>
          <li>A sample space lists the outcomes, and an event is a set of them.</li>
          <li>With N equally likely outcomes, an event with k of them has probability k/N.</li>
          <li>Counting fails when the outcomes listed are not equally likely: two coins give at least one head with probability 3/4, not 2/3.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/probability/conditional-probability" className={LINK}>
            Conditional Probability
          </Link>{' '}
          for shrinking the sample space, and <ModuleLink href="/statistics">Statistics</ModuleLink> for estimating probabilities from data.
        </p>
      </SummaryCard>
    </ProbabilityPageLayout>
  );
}
