import React from 'react';
import type { Metadata } from 'next';
import { StatisticsPageLayout } from '@/components/Statistics/StatisticsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { LadyTastingTea } from '@/components/Statistics/Testing/LadyTastingTea';
import { ShuffleTheLabels } from '@/components/Statistics/Testing/ShuffleTheLabels';
import { WhatPValuesDo } from '@/components/Statistics/Testing/WhatPValuesDo';

export const metadata: Metadata = {
  title: 'Hypothesis Tests | Statistics | MathAtlas',
  description:
    'Could chance alone have done this? Run Fisher’s tea-tasting experiment, shuffle the labels on Student’s sleep data to build a permutation test, and repeat one experiment 10,000 times to see what p-values really do.',
};

export default function HypothesisTestsPage() {
  return (
    <StatisticsPageLayout slug="hypothesis-tests">
      <PageHeader title="Hypothesis Tests" theme="teal">
        <p>
          Something happened: the treated group did better, the lady named the cups. Before believing it, ask one
          question: how often would chance alone do as well? A hypothesis test answers that question by imagining the
          world in which nothing is going on, and seeing how unusual the result would be there.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Lady Tasting Tea"
          theme="teal"
          description={
            <p>
              Press Serve the tea a few times and compare her score with the sky bars, the scores a pure guesser would
              get. Then redesign the experiment with 6 or 12 cups, and press Repeat 1,000 times to see how often a
              taster of that skill convinces you.
            </p>
          }
        />
        <LadyTastingTea />
        <DeepDive title="Fisher’s Experiment and the Logic of a Test" accentColor="teal">
          <p>
            R. A. Fisher described the experiment in <em>The Design of Experiments</em> (1935). A lady claims she can
            tell by taste whether the milk or the tea went into the cup first. Eight cups are prepared, four each way,
            and presented in random order; she is told the design and must pick out the four milk-first cups. The lady
            is said to have been the algologist Muriel Bristol, a colleague of Fisher’s at Rothamsted, and by one
            later account she identified every cup correctly. That part is an anecdote; the design is what matters.
          </p>
          <p>
            A significance test has four steps. State a <em>null hypothesis</em>: here, that she cannot tell and is
            guessing. Choose a test statistic: the number of milk-first cups she names correctly. Find the
            distribution of that statistic if the null hypothesis is true. Then report how far out the observation
            lies: the <em>p-value</em> is the probability, under the null hypothesis, of a result at least as extreme
            as the one seen.
          </p>
          <p>
            There are C(8, 4) = 70 ways to choose four cups from eight, and a guesser is equally likely to make any of
            them. Exactly k right means choosing k of the four milk-first cups and 4 − k of the four others, which can
            be done in C(4, k) × C(4, 4 − k) ways: 1, 16, 36, 16 and 1 ways for k = 0 to 4. This is the hypergeometric
            distribution. All four right has p = 1/70 ≈ 0.014. Three right has p = 17/70 ≈ 0.24, which is not
            convincing at all. With six cups even a perfect score has p = 1/20; with twelve, five right out of six
            still has p = 37/924 ≈ 0.04.
          </p>
          <p>
            Randomising the order is what makes the calculation valid. Because chance decided which cups went where,
            “all 70 selections are equally likely” is a fact about the experiment and not an assumption about the
            lady, the cups or the tea. Fisher suggested 0.05 as a convenient threshold in{' '}
            <em>Statistical Methods for Research Workers</em> (1925). It is a convention, not a law of nature.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Shuffle the Labels"
          theme="teal"
          description={
            <p>
              Press Step to deal the group labels out at random and watch the new difference drop into the histogram,
              then press × 5,000. Switch to Student’s sleep data and compare the two-group analysis with the paired
              one; drag any dot to change the data.
            </p>
          }
        />
        <ShuffleTheLabels />
        <DeepDive title="Permutation Tests and What a p-value Is" accentColor="teal">
          <p>
            If the treatment does nothing, the labels “control” and “treatment” are arbitrary, and any other way of
            dealing them out was just as likely to occur. So deal them out again, many times, and see how often the
            difference between the groups is as large as the one observed. That is a permutation test. It needs no
            formula and no bell curve, only the random assignment itself. For paired data, where each patient
            received both treatments, the labels are swapped within each pair, which flips the sign of that patient’s
            difference.
          </p>
          <p>
            Student’s sleep data record the extra hours of sleep of ten patients on each of two drugs. Treated as two
            unrelated groups, the 184,756 ways of relabelling give a two-sided p of about 0.08. Treated correctly as
            pairs, only 4 of the 1,024 sign patterns do as well as the data: p ≈ 0.004. The numbers are the same; the
            paired test is sharper because each patient is their own control, so the large differences between
            patients drop out of the comparison.
          </p>
          <p>
            Permutation tests go back to Fisher (1935) and Pitman (1937). They were impractical before computers, and
            the t-test and its relatives served as approximations that need only a table. The dashed curve in the
            demo is that approximation: Welch’s t-test gives p = 0.079 for the two groups and the paired t-test gives
            p = 0.0028. The classical test is a shortcut for the shuffle.
          </p>
          <p>
            A p-value is the probability, computed assuming the null hypothesis, of a result at least as extreme as
            the one observed. It is <strong>not</strong> the probability that the null hypothesis is true, and it is
            not the probability that the result was “due to chance”. Nor does statistical significance say anything
            about the size or importance of an effect, so always report the estimate and its interval as well: here, a
            mean gain of 1.58 hours, with a 95% confidence interval from 0.70 to 2.46.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What p-values Do"
          theme="teal"
          description={
            <p>
              Slide the true effect down to zero and watch the histogram of p-values go flat, then raise it and watch
              them pile up near zero. Keep an eye on the strip of 25 consecutive p-values, and move the last slider to
              see how much a result just under 0.05 is worth.
            </p>
          }
        />
        <WhatPValuesDo />
        <DeepDive title="Uniform Under the Null, and Two Schools of Testing" accentColor="teal">
          <p>
            When the null hypothesis is true and the test statistic is continuous, the p-value is uniformly
            distributed between 0 and 1: p ≤ 0.05 happens 5% of the time, p ≤ 0.5 half the time. That is exactly what
            makes the rule “reject when p &lt; α” have a false-alarm rate of α. For a discrete statistic, such as the
            number of cups in the first demo, only certain p-values can occur and the rate is at most α.
          </p>
          <p>
            Jerzy Neyman and Egon Pearson (1933) framed testing as a decision between two hypotheses with two kinds of
            error: rejecting a true null, with probability α, and failing to reject a false one, with probability β.
            They called 1 − β the <em>power</em> of the test. Fisher treated the p-value differently, as a graded
            measure of the evidence against the null in a single experiment. Textbook practice is an uneasy mixture
            of the two.
          </p>
          <p>
            Two things in the demo surprise most people. A p-value is itself a random quantity, and when power is
            moderate it varies enormously between exact replications of one experiment. And a p-value just under 0.05
            is weak evidence: such results are nearly as common when there is no effect as when there is a modest one,
            so how many of them are false alarms depends mostly on how many of the hypotheses tested were true nulls
            to begin with, a number no p-value contains.
          </p>
          <p>
            The American Statistical Association’s 2016 statement on p-values warns against the common misreadings:
            a p-value does not measure the probability that a hypothesis is true, or the size of an effect, and
            conclusions should not rest only on whether it passes a threshold. See also: When Tests Mislead.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A test asks how often chance alone, in a world where nothing is going on, would do at least as well.</li>
          <li>
            Shuffling the labels answers that directly; the t-test is a shortcut for the shuffle, and pairing makes it
            far sharper.
          </li>
          <li>
            A p-value is the chance of data this extreme if the null is true, not the chance that the null is true.
          </li>
          <li>
            Under a true null p-values are uniform, so 5% fall below 0.05; under a real effect they still vary widely.
          </li>
        </ul>
      </SummaryCard>
    </StatisticsPageLayout>
  );
}
