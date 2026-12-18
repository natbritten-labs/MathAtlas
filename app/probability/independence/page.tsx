import React from 'react';
import Link from 'next/link';
import { ProbabilityPageLayout } from '@/components/Probability/ProbabilityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Theorem } from '@/components/ProofTechniques/shared/Proof';
import { StreaksDemo } from '@/components/Probability/Independence/StreaksDemo';
import { StreakBiasDemo } from '@/components/Probability/Independence/StreakBiasDemo';
import { EventsDemo } from '@/components/Probability/Independence/EventsDemo';

const LINK = 'text-module hover:underline';

export default function IndependencePage() {
  return (
    <ProbabilityPageLayout slug="independence">
      <PageHeader title="Independence" theme="amber">
        <p>
          Two events are independent when learning that one happened leaves the chance of the other unchanged. A coin has no memory, so each toss is independent of the
          last. People find that hard to believe: they expect randomness to even itself out, write “random” sequences with too few long runs, and feel that a tail is
          due after a string of heads. And independence has subtleties of its own, such as events that are independent in pairs but not all together.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Real or Made Up?"
          theme="amber"
          description={
            <p>
              Type a sequence of heads and tails that you think looks random, or start from the made-up one already there. Then compare its longest run and how often it
              switches with a real random sequence and with the exact distribution.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <StreaksDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          In 100 fair tosses the longest run is usually between 5 and 8, and a run of at least 6 happens about four times in five. Made-up sequences rarely contain
          one. They also switch between heads and tails too often: a coin switches on about half its tosses, and people’s attempts at randomness usually switch more than that.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Gambler’s Fallacy and the Streak Bias"
          theme="amber"
          description={
            <p>
              After a run of heads, is a tail more likely? Count every flip that follows a run, and the answer is no: half are heads. But there is a subtle way to
              measure it that seems to say yes.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <StreakBiasDemo />
        </ClientOnly>
        <Theorem kind="Theorem" name="Miller and Sanjurjo, 2018" accent="amber">
          In a sequence of n fair coin flips, the expected proportion of heads among the flips that immediately follow k heads in a row is strictly less than 1/2,
          for every k ≥ 1 and every sequence length n ≥ k + 2. (With n = k + 1, only the last flip can follow the streak, and the average is exactly 1/2.)
        </Theorem>
        <DeepDive title="How the bias overturned a famous result" accentColor="amber">
          <p>
            The flips are fair and each flip after a streak is heads with probability ½. The bias comes from averaging a ratio per sequence. In a sequence where a streak
            continues, it produces several qualifying flips, so a high proportion of heads is diluted over many flips. In a sequence where it breaks, there are few, so a
            low proportion counts in full. Averaging the per-sequence proportions with equal weight tilts the result downwards. With k = 1 and four flips the average is
            17/42, not ½.
          </p>
          <p>
            Thomas Gilovich, Robert Vallone and Amos Tversky (1985) found that basketball players hit no more often after a run of hits than after misses, and concluded
            that the “hot hand” is an illusion. Joshua Miller and Adam Sanjurjo (<em>Econometrica</em>, 2018) showed that the measure used is biased in exactly this way, so
            that “no difference” is in fact evidence of a hot hand, and that correcting for the bias reverses the original conclusion. The gambler’s fallacy is still a
            fallacy for coins. What changed is how carefully streaks have to be measured.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Independent, Exclusive, or Neither"
          theme="amber"
          description={
            <p>
              Independent and mutually exclusive are often confused, and they are nearly opposites. Set the probabilities and see. Then switch to three events built from
              two coins that are independent two at a time but not all three at once.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <EventsDemo />
        </ClientOnly>
        <Theorem kind="Definition" name="independence" accent="amber">
          Events A and B are independent if P(A and B) = P(A) · P(B). Events A, B and C are mutually independent if every pair is independent and also P(A and B and C)
          = P(A) · P(B) · P(C).
        </Theorem>
        <DeepDive title="Why pairwise is not enough" accentColor="amber">
          <p>
            Toss two fair coins. Let A be “the first is heads”, B “the second is heads” and C “the coins differ”. Each has probability ½, and each pair overlaps in exactly
            one of the four outcomes, probability ¼ = ½ · ½, so every pair is independent. But A and B together make C impossible. Knowing two of the events tells you the
            third, so the three are not mutually independent. Examples of this kind are usually credited to Sergei Bernstein.
          </p>
          <p>
            The distinction matters whenever a conclusion rests on many events at once, such as the chance that several safety systems fail together. For independence
            used in a courtroom, and misused, see{' '}
            <Link href="/probability/bayes-theorem" className={LINK}>
              Bayes’ Theorem
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Independent means P(A and B) = P(A) · P(B): learning one leaves the other’s chance unchanged.</li>
          <li>A coin has no memory. After any run, the next flip is still 50–50.</li>
          <li>Real random sequences are streakier than made-up ones: in 100 tosses the longest run is usually 5 to 8.</li>
          <li>Averaging the share of heads after a streak within short sequences gives less than ½, a bias that reversed the classic hot-hand result.</li>
          <li>Mutually exclusive events with positive probability are dependent, and pairwise independence does not imply mutual independence.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/probability/random-walks" className={LINK}>
            Random Walks
          </Link>{' '}
          for how long a fair game stays one-sided, and{' '}
          <Link href="/probability/law-of-large-numbers" className={LINK}>
            The Law of Large Numbers
          </Link>{' '}
          for why averages settle without anything evening out.
        </p>
      </SummaryCard>
    </ProbabilityPageLayout>
  );
}
