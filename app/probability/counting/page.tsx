import React from 'react';
import Link from 'next/link';
import { ProbabilityPageLayout } from '@/components/Probability/ProbabilityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { SelectionsDemo } from '@/components/Probability/Counting/SelectionsDemo';
import { BirthdayDemo } from '@/components/Probability/Counting/BirthdayDemo';
import { PokerDemo } from '@/components/Probability/Counting/PokerDemo';

const LINK = 'text-module hover:underline';

export default function CountingPage() {
  return (
    <ProbabilityPageLayout slug="counting">
      <PageHeader title="Counting" theme="amber">
        <p>
          When outcomes are equally likely, probability is counting: favourable outcomes over all outcomes. The counts get large fast, and the shortcuts for them are
          worth knowing well. Then the birthday problem, where counting pairs instead of people turns a surprise into something obvious, and poker, where every hand
          has an exact count you can check against hands actually dealt.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Four Ways to Choose"
          theme="amber"
          description={
            <p>
              Choosing k things from n comes in four kinds, depending on whether order matters and whether the same thing can be chosen twice. The demo lists every
              selection by brute force and checks the formula against the list.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <SelectionsDemo />
        </ClientOnly>
        <Theorem kind="Theorem" name="ordered and unordered selections" accent="amber">
          The number of ordered selections of k distinct items from n is n!/(n − k)!. Each unordered selection appears in k! orders, so the number of unordered
          selections is the binomial coefficient C(n, k) = n!/(k!(n − k)!).
        </Theorem>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Birthday Problem"
          theme="amber"
          description={
            <p>
              How many people must be in a room before two of them probably share a birthday? Most people guess somewhere near 183, half of 365. The answer is 23.
              Slide the room size and compare the exact chance with simulated rooms.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <BirthdayDemo />
        </ClientOnly>
        <Formula>P(no shared birthday among n) = (365/365) · (364/365) · (363/365) ⋯ ((365 − n + 1)/365)</Formula>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The guess of 183 answers a different question: how many people you need before one of them shares <em>your</em> birthday, which takes 253 for a better-than-even
          chance. A match between any two people is much easier, because 23 people form 253 pairs.
        </p>
        <DeepDive title="Why the answer grows like √days" accentColor="amber">
          <p>
            With d equally likely days, each pair matches with probability 1/d, and n people form about n²/2 pairs. Treating the pairs as nearly independent, the chance
            of no match is about e<sup>−n²/2d</sup>, which equals ½ when n ≈ √(2 d ln 2) ≈ 1.18√d. For d = 365 that gives 22.5. The same square root is why a hash
            function with 2<sup>64</sup> outputs starts producing collisions after about 2<sup>32</sup> inputs, the basis of the “birthday attack” in cryptography.
          </p>
          <p>
            The problem is usually traced to Harold Davenport, who is said to have posed it around 1927 without publishing it, and Richard von Mises published a
            version in 1939. Real birthdays are not quite uniform, and the unevenness only makes a match more likely.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Every Poker Hand"
          theme="amber"
          description={
            <p>
              A five-card hand from 52 cards is an unordered selection without repeats: C(52, 5) = 2,598,960 hands, all equally likely. Counting each kind is a small
              exercise in choosing ranks and suits. Deal hands and watch the shares line up with the counts.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <PokerDemo />
        </ClientOnly>
        <Formula>full house: 13 · C(4, 3) · 12 · C(4, 2) = 3,744 &nbsp; two pair: C(13, 2) · C(4, 2)² · 11 · 4 = 123,552</Formula>
        <DeepDive title="Counting a full house" accentColor="amber">
          <p>
            Choose the rank of the three of a kind (13 ways) and which three of its four suits (C(4, 3) = 4). Then choose a different rank for the pair (12 ways) and two
            of its suits (C(4, 2) = 6). Every full house arises exactly once, so there are 13 · 4 · 12 · 6 = 3,744. Two pair needs care: the two paired ranks are
            chosen together as an unordered pair, C(13, 2), because choosing “kings then fives” and “fives then kings” separately would count each hand twice.
          </p>
          <p>
            The ranking of poker hands follows these counts: the rarer the kind, the higher it ranks. For much more on counting, see{' '}
            <ModuleLink href="/combinatorics">Combinatorics</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Ordered selections without repeats: n!/(n − k)!. Unordered: C(n, k). With repeats: nᵏ ordered, C(n + k − 1, k) unordered.</li>
          <li>Among 23 people, a shared birthday is more likely than not (50.7%), because 23 people form 253 pairs.</li>
          <li>With d equally likely values, collisions appear after about 1.18√d draws.</li>
          <li>Of the 2,598,960 poker hands, 3,744 are full houses and 40 are straight flushes.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/probability/random-variables-and-expectation" className={LINK}>
            Random Variables and Expectation
          </Link>{' '}
          for the expected number of matches, and <ModuleLink href="/cryptography">Cryptography</ModuleLink> for birthday attacks on hash functions.
        </p>
      </SummaryCard>
    </ProbabilityPageLayout>
  );
}
