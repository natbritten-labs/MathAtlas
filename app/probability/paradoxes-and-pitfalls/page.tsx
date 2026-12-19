import React from 'react';
import Link from 'next/link';
import { ProbabilityPageLayout } from '@/components/Probability/ProbabilityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { SimpsonDemo } from '@/components/Probability/Paradoxes/SimpsonDemo';
import { RegressionDemo } from '@/components/Probability/Paradoxes/RegressionDemo';
import { BertrandDemo } from '@/components/Probability/Paradoxes/BertrandDemo';
import { EnvelopesDemo } from '@/components/Probability/Paradoxes/EnvelopesDemo';

const LINK = 'text-module hover:underline';

export default function ParadoxesAndPitfallsPage() {
  return (
    <ProbabilityPageLayout slug="paradoxes-and-pitfalls">
      <PageHeader title="Paradoxes and Pitfalls" theme="amber">
        <p>
          Some mistakes in probability are not arithmetic slips but traps that catch careful people: in courtrooms, hospitals, sports commentary and university
          admissions. Each of the four here has a simple explanation once it is seen, and each is worth seeing in action, because the wrong answer keeps feeling right.
          The base-rate fallacy, Monty Hall and the gambler&rsquo;s fallacy have lessons of their own; these are four more.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Simpson’s Paradox"
          theme="amber"
          description={
            <p>
              In autumn 1973 the University of California, Berkeley admitted a much larger share of its male graduate applicants than its female ones. Was it biased
              against women? Look department by department.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <SimpsonDemo />
        </ClientOnly>
        <DeepDive title="What the Berkeley study concluded" accentColor="amber">
          <p>
            Peter Bickel, Eugene Hammel and William O&rsquo;Connell published the analysis in <em>Science</em> in 1975. Over all 12,763 applications, about 44% of the 8,442 men and
            35% of the 4,321 women were admitted; the six largest departments are shown here. Within departments they found no significant bias against women, and a small one in their
            favour. The pooled gap arose because women applied in greater numbers to departments that were harder to get into for everyone. The paper did not settle
            why the application patterns differed.
          </p>
          <p>
            The lesson is general: an association in pooled data can weaken, vanish or reverse when a third variable is taken into account, and the data alone cannot say
            which comparison is the right one. That needs a causal story, the subject of the causation lesson in <ModuleLink href="/statistics">Statistics</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Regression to the Mean"
          theme="amber"
          description={
            <p>
              Take the best performers on one test and test them again. They will usually do worse. Nothing has happened to them: part of what made them top was luck.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <RegressionDemo />
        </ClientOnly>
        <Formula>E[second score | first score = x] = ρ x, &nbsp; ρ = Var(skill) / Var(score)</Formula>
        <DeepDive title="Galton’s heights, and the sophomore slump" accentColor="amber">
          <p>
            Francis Galton noticed the effect in 1886, in the heights of parents and their adult children: children of very tall parents were tall, but on average less
            extreme than their parents. He called it regression towards mediocrity, and at first looked for a biological cause. It is purely statistical, and runs both
            ways: the parents of very tall children are also less extreme than the children.
          </p>
          <p>
            It explains the rookie of the year who disappoints in the second season, the company that tops a league table and then slips, and why a treatment given to
            patients at their worst seems to work even when it does nothing. Without a comparison group, regression to the mean looks like an effect.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Bertrand’s Paradox"
          theme="amber"
          description={
            <p>
              Choose a chord of a circle at random. What is the probability that it is longer than a side of the equilateral triangle inscribed in the circle? Three
              natural answers disagree.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <BertrandDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Joseph Bertrand published the puzzle in his <em>Calcul des probabilités</em> of 1889, as a warning against the principle of indifference: &ldquo;at
          random&rdquo; means nothing until the distribution is specified, and with infinitely many outcomes there is no single natural choice. It is one of the reasons
          probability eventually needed the careful foundations in{' '}
          <Link href="/probability/what-probability-is-made-of" className={LINK}>
            What Probability Is Made Of
          </Link>
          . In 1973 Edwin Jaynes argued that only the random-radius method gives an answer that does not change when the circle is moved or resized, which picks
          out 1/2; not everyone accepts that this settles it.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Two Envelopes"
          theme="amber"
          description={
            <p>
              Two envelopes hold money, one twice as much as the other. You pick one and see what is inside. Should you switch? The other is equally likely to hold half
              or double, so on average it is worth a quarter more. Then you should switch again, and again.
            </p>
          }
        />
        <ClientOnly minHeight={540}>
          <EnvelopesDemo />
        </ClientOnly>
        <DeepDive title="Where the argument breaks" accentColor="amber">
          <p>
            The argument assumes that, whatever amount you see, the other envelope is equally likely to hold half or double. No probability distribution on amounts can
            make that true for every amount, because it would need equal weight on infinitely many doublings. Once a real distribution is chosen, the amount you see
            carries information, and the right decision depends on it. For distributions where switching looks good for every amount, the expected amount is infinite,
            and the paradox becomes one about comparing infinities, like the St Petersburg game in{' '}
            <Link href="/probability/random-variables-and-expectation" className={LINK}>
              Random Variables and Expectation
            </Link>
            .
          </p>
          <p>
            The puzzle grew out of a two-neckties problem by Maurice Kraitchik and was popularised by Martin Gardner and, in its envelope form, by Barry Nalebuff in 1989.
            The random-threshold strategy, which beats 50% against any distribution of amounts, is due to Thomas Cover.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Simpson&rsquo;s paradox: pooled rates can reverse group by group when the groups are mixed differently.</li>
          <li>Regression to the mean: extreme scores are partly luck, so a remeasured group falls back by a predictable factor.</li>
          <li>Bertrand&rsquo;s paradox: &ldquo;at random&rdquo; is meaningless until the distribution is stated.</li>
          <li>Two envelopes: &ldquo;equally likely half or double, whatever you see&rdquo; is impossible for any real distribution.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/probability/bayes-theorem" className={LINK}>
            Bayes&rsquo; Theorem
          </Link>{' '}
          for the base-rate fallacy and the prosecutor&rsquo;s fallacy, and{' '}
          <Link href="/probability/conditional-probability" className={LINK}>
            Conditional Probability
          </Link>{' '}
          for Monty Hall.
        </p>
      </SummaryCard>
    </ProbabilityPageLayout>
  );
}
