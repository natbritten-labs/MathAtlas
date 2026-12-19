import React from 'react';
import Link from 'next/link';
import { ProbabilityPageLayout } from '@/components/Probability/ProbabilityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { NaturalFrequencyDemo } from '@/components/Probability/Bayes/NaturalFrequencyDemo';
import { TwoDeathsDemo } from '@/components/Probability/Bayes/TwoDeathsDemo';
import { CoinUpdatingDemo } from '@/components/Probability/Bayes/CoinUpdatingDemo';

const LINK = 'text-module hover:underline';

export default function BayesTheoremPage() {
  return (
    <ProbabilityPageLayout slug="bayes-theorem">
      <PageHeader title="Bayes’ Theorem" theme="amber">
        <p>
          The probability of a positive test given a disease is not the probability of the disease given a positive test. Mixing the two up is one of the most
          common and most costly mistakes in reasoning about chance. Bayes’ theorem turns one into the other, and the base rate, how common the thing is to begin with,
          is the ingredient people leave out.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Base Rates and Natural Frequencies"
          theme="amber"
          description={
            <p>
              A condition affects 1% of people. A test catches 90% of cases and wrongly flags 9% of healthy people. You test positive. How worried should you be?
              Count people instead of probabilities and the answer is easy to see.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <NaturalFrequencyDemo />
        </ClientOnly>
        <Theorem kind="Theorem" name="Bayes" accent="amber">
          P(A | B) = P(B | A) · P(A) / P(B), where P(B) = P(B | A) P(A) + P(B | not A) P(not A).
        </Theorem>
        <Formula>P(ill | positive) = (0.9 × 0.01) / (0.9 × 0.01 + 0.09 × 0.99) = 0.009 / 0.0981 ≈ 9%</Formula>
        <DeepDive title="Why counting people helps" accentColor="amber">
          <p>
            In a 2007 report, Gerd Gigerenzer and colleagues described giving 160 gynaecologists exactly this problem for mammography screening. The most common answer
            was 90%; the right one is about 9%. Stated as natural frequencies (of 1,000 women, 10 have cancer and 9 of them test positive; of the other 990, about 89
            also test positive), most people find the answer quickly: 9 of the 98 positives. The frequencies make the base rate visible instead of leaving it buried in a
            formula.
          </p>
          <p>
            In odds form the theorem is shorter still: posterior odds = prior odds × likelihood ratio. The likelihood ratio of a positive here is 0.9/0.09 = 10, so prior
            odds of 1 to 99 become 10 to 99. A second independent positive multiplies by 10 again.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Prosecutor’s Fallacy"
          theme="amber"
          description={
            <p>
              In 1999 Sally Clark, a solicitor, was convicted of murdering her two baby sons. A figure given at her trial, 1 in 73 million, was taken by many to be the
              chance that she was innocent. It was nothing of the kind. Explore what the right comparison looks like.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <TwoDeathsDemo />
        </ClientOnly>
        <Formula>P(evidence | innocent) is not P(innocent | evidence)</Formula>
        <DeepDive title="The Sally Clark case" accentColor="amber">
          <p>
            Christopher Clark died in December 1996, aged eleven weeks, and his brother Harry in January 1998, aged eight weeks. In November 1999 their mother was
            convicted of murdering both. The paediatrician Roy Meadow told the court that the chance of two sudden infant deaths in a family like hers was about 1 in 73
            million, obtained by squaring a figure of 1 in 8,543 for one such death. An appeal in October 2000 failed.
          </p>
          <p>
            In October 2001 the Royal Statistical Society issued a statement criticising the figure, and it later wrote to the Lord Chancellor. There were two errors.
            Squaring assumes the deaths are independent, but genetic and environmental factors shared by siblings make a second death more likely after a first. And
            even a correct figure for two natural deaths is the probability of the evidence given innocence, not of innocence given the evidence. Two murders by one
            parent are also very rare, and the evidence has to be weighed by comparing the two explanations: the prosecutor’s fallacy is to skip that comparison.
          </p>
          <p>
            Sally Clark’s convictions were quashed at a second appeal in January 2003, after it emerged that test results suggesting Harry had died of an infection had
            not been disclosed. Roy Meadow was struck off by the General Medical Council in 2005 and reinstated on appeal in 2006. Sally Clark died in March 2007. The
            case is a standard warning about statistics in court.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Updating a Belief"
          theme="amber"
          description={
            <p>
              Bayes’ theorem also describes learning from a stream of evidence. Treat every possible bias of a coin as a hypothesis, start from a prior, and update after
              each flip. Today’s posterior is tomorrow’s prior.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <CoinUpdatingDemo />
        </ClientOnly>
        <Formula>posterior(p) ∝ prior(p) × pʰ (1 − p)ᵗ &nbsp; after h heads and t tails</Formula>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Thomas Bayes’s essay on the problem was published in 1763, two years after his death, by Richard Price. Pierre-Simon Laplace developed the method
          independently and much further. For using it with real data, see <ModuleLink href="/statistics">Statistics</ModuleLink>.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>P(positive | ill) and P(ill | positive) are different numbers. Bayes’ theorem converts one into the other using the base rate.</li>
          <li>With a rare condition, most positives can be false even for a good test.</li>
          <li>Natural frequencies (counts of people) make the base rate visible.</li>
          <li>The prosecutor’s fallacy confuses the chance of the evidence given innocence with the chance of innocence given the evidence.</li>
          <li>Repeated updating narrows a belief, and with enough evidence different priors agree.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/probability/conditional-probability" className={LINK}>
            Conditional Probability
          </Link>{' '}
          for the rule underneath, and <ModuleLink href="/machine-learning">Machine Learning</ModuleLink> for Bayesian reasoning at scale.
        </p>
      </SummaryCard>
    </ProbabilityPageLayout>
  );
}
