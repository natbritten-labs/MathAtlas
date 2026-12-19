import React from 'react';
import Link from 'next/link';
import { ProbabilityPageLayout } from '@/components/Probability/ProbabilityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Theorem } from '@/components/ProofTechniques/shared/Proof';
import { PointsDemo } from '@/components/Probability/Foundations/PointsDemo';
import { AxiomsDemo } from '@/components/Probability/Foundations/AxiomsDemo';
import { RationalsDemo } from '@/components/Probability/Foundations/RationalsDemo';

const LINK = 'text-module hover:underline';

export default function WhatProbabilityIsMadeOfPage() {
  return (
    <ProbabilityPageLayout slug="what-probability-is-made-of">
      <PageHeader title="What Probability Is Made Of" theme="amber">
        <p>
          For most of its history probability was a collection of clever methods for games of chance, with no agreed answer to what a probability actually is. It
          began with a letter about a gambling dispute in 1654 and became a branch of mathematics in 1933, when Andrey Kolmogorov wrote down three axioms that every
          probability must obey. This lesson follows that path, from counting the ways a game can end to the infinite sets that forced the axioms to be careful.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Problem of Points"
          theme="amber"
          description={
            <p>
              Two players stake equal money on a game to a fixed number of wins, and have to stop early. How should the pot be divided? Set the score and compare the two
              solutions from 1654 with games played to the end.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <PointsDemo />
        </ClientOnly>
        <DeepDive title="Pascal, Fermat and the letters of 1654" accentColor="amber">
          <p>
            The problem was old: Luca Pacioli discussed it in 1494 and got it wrong, by dividing according to the games already won. In the summer of 1654 Blaise Pascal
            and Pierre de Fermat solved it in an exchange of letters. Fermat imagined the remaining rounds all being played and counted the outcomes; Pascal reasoned
            backwards from the end, valuing each position as the average of the next two. Both gave the same split, and both looked forward, to what could still happen,
            rather than back at the score. That shift is the beginning of expected value.
          </p>
          <p>
            Christiaan Huygens heard of the work and wrote the first printed book on probability in 1657. Jacob Bernoulli&rsquo;s <em>Ars Conjectandi</em> (1713) added
            the law of large numbers, Abraham de Moivre found the normal approximation in 1733, and Pierre-Simon Laplace&rsquo;s <em>Théorie analytique des
            probabilités</em> (1812) gathered it all, defining probability as the number of favourable cases divided by the number of equally likely cases.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Kolmogorov’s Axioms"
          theme="amber"
          description={
            <p>
              Laplace&rsquo;s definition needs equally likely cases, which a loaded die does not have. Kolmogorov&rsquo;s axioms need nothing of the kind. Build a
              probability on six outcomes, choose two events, and check the rules.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <AxiomsDemo />
        </ClientOnly>
        <Theorem kind="Definition" name="Kolmogorov, 1933" accent="amber">
          A probability on a sample space Ω assigns to each event A a number P(A) such that (1) P(A) ≥ 0; (2) P(Ω) = 1; and (3) for any sequence of events A₁, A₂, …
          no two of which overlap, P(A₁ ∪ A₂ ∪ …) = P(A₁) + P(A₂) + ….
        </Theorem>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Everything else follows: P(not A) = 1 − P(A), the addition rule, conditional probability, independence, and the limit theorems. The axioms say nothing about
          what probability means, frequency or degree of belief, which is why both camps in{' '}
          <Link href="/probability/what-is-probability" className={LINK}>
            What Is Probability?
          </Link>{' '}
          can use them. David Hilbert had asked for such an axiomatic foundation in 1900, as part of the sixth of his famous problems.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Infinitely Many Events"
          theme="amber"
          description={
            <p>
              The third axiom allows infinitely many events, not just two or three. Here is why that matters. Pick a number uniformly between 0 and 1. What is the
              chance it is a fraction?
            </p>
          }
        />
        <ClientOnly minHeight={480}>
          <RationalsDemo />
        </ClientOnly>
        <DeepDive title="Measure theory, and sets with no probability" accentColor="amber">
          <p>
            The covering argument shows that the fractions together have probability 0, but only because probability adds up over the infinitely many fractions, one
            interval each. Without countable additivity a probability could give every single number probability 0 and still give the fractions probability 1. Henri
            Lebesgue built the theory of length that makes this work in 1902, and Émile Borel used it for probability; Kolmogorov&rsquo;s insight was that a probability
            is exactly a measure of total size 1.
          </p>
          <p>
            The care goes one step further. In 1905 Giuseppe Vitali constructed a set of numbers between 0 and 1 that can be given no length at all, consistently with
            the rules. So a probability is defined only on a chosen family of events, the measurable sets, and the question &ldquo;what is the probability of this
            set?&rdquo; can have no answer. See <ModuleLink href="/measure-theory">Measure Theory</ModuleLink> for the whole story.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Pascal and Fermat (1654) split an interrupted game by counting how it could have ended: probability began by looking forward.</li>
          <li>Kolmogorov (1933) defined probability by three axioms: non-negative, total 1, and additive over any sequence of non-overlapping events.</li>
          <li>Countable additivity is what lets probability handle infinite sets: the fractions in [0, 1] have probability 0.</li>
          <li>Some sets cannot be given a probability at all, so probabilities live on a family of measurable events.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/measure-theory">Measure Theory</ModuleLink> for the full construction, and{' '}
          <Link href="/probability/law-of-large-numbers" className={LINK}>
            The Law of Large Numbers
          </Link>{' '}
          for the first theorem that needed it.
        </p>
      </SummaryCard>
    </ProbabilityPageLayout>
  );
}
