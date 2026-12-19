import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AlgorithmsPageLayout } from '@/components/Algorithms/AlgorithmsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { EuclidDemo } from '@/components/Algorithms/WhatIsAnAlgorithm/EuclidDemo';
import { DoublingDemo } from '@/components/Algorithms/WhatIsAnAlgorithm/DoublingDemo';
import { EuclidMapDemo } from '@/components/Algorithms/WhatIsAnAlgorithm/EuclidMapDemo';

export const metadata: Metadata = {
  title: 'What Is an Algorithm? | Algorithms | MathAtlas',
  description:
    'Precise steps that always finish with the right answer. Run Euclid’s algorithm as a rectangle cut into squares, multiply by doubling and halving, and see how a loop invariant proves an algorithm correct.',
};

const LINK = 'text-module hover:underline';

export default function WhatIsAnAlgorithmPage() {
  return (
    <AlgorithmsPageLayout slug="what-is-an-algorithm">
      <div className="space-y-12">
        <PageHeader title="What Is an Algorithm?">
          <p>
            An algorithm is a finite list of precise steps that turns any allowed input into the right output, and always stops. A recipe that says “season to taste” is not one; a
            recipe that a machine could follow without judgement is. Two questions follow every algorithm around. Is it correct, for every input and not just the ones we tried? And
            how much work does it do as the input grows? This lesson takes the first question, using one of the oldest algorithms still in daily use.
          </p>
        </PageHeader>

        <section className="space-y-4">
          <SectionHeader
            title="Euclid’s Algorithm"
            description={
              <p>
                To find the greatest common divisor of two numbers, divide the larger by the smaller and keep the remainder; repeat with the smaller number and the remainder until
                the remainder is 0. Step it and watch the rectangle: each division cuts off as many squares as fit, and the last square size is the answer.
              </p>
            }
          />
          <ClientOnly minHeight={620}>
            <EuclidDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Euclid gives this procedure in Book VII of the <em>Elements</em>, around 300 BC, in a subtractive form: take the smaller number away from the larger again and again.
            Division does many subtractions at once, which is why the step counts differ so much for a pair like 1 000 000 and 7. Each step keeps one fact unchanged, and that
            unchanging fact is what makes the answer right.
          </p>
          <TheoremProof
            accent="indigo"
            name="Euclid, Elements VII.2"
            statement={
              <>
                For whole numbers a ≥ b &gt; 0, write a = qb + r with 0 ≤ r &lt; b. Then gcd(a, b) = gcd(b, r). Hence the algorithm stops, and returns gcd(a, b).
              </>
            }
          >
            <p>
              If d divides a and b, it divides r = a − qb. If d divides b and r, it divides a = qb + r. So the pairs (a, b) and (b, r) have exactly the same common divisors, and the
              same greatest one. This is the <em>loop invariant</em>: before every step, the gcd of the current pair equals the gcd of the original pair.
            </p>
            <p>
              The second number strictly decreases (r &lt; b) and stays a whole number, so it reaches 0 after finitely many steps. Then the pair is (g, 0), whose gcd is g, and by the
              invariant g is the gcd of the original pair.
            </p>
          </TheoremProof>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="An Invariant You Can Watch"
            description={
              <p>
                An even older method multiplies by halving one number and doubling the other, adding the doubled number whenever the halved one is odd. Why it works is not obvious
                until you watch the green column: one quantity never changes.
              </p>
            }
          />
          <ClientOnly minHeight={540}>
            <DoublingDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            The Rhind mathematical papyrus, copied by the scribe Ahmes around 1550 BC, multiplies by doubling in the same spirit, and the method survived as “Russian peasant”
            multiplication. It is also how computers multiply in binary: the rows where y is odd are the 1 bits of y. Writing down the invariant, here total + x·y = a·b, and checking
            that each step preserves it, is the standard way to prove a loop correct. Two more invariants, for binary search and for sorting, appear in{' '}
            <Link href="/algorithms/searching" className={LINK}>
              Searching
            </Link>{' '}
            and{' '}
            <Link href="/algorithms/simple-sorts" className={LINK}>
              Simple Sorts
            </Link>
            .
          </p>
          <DeepDive title="Proving a loop correct" accentColor="indigo">
            <p>
              A loop invariant proof has three parts, much like induction. <strong>Initialisation</strong>: the invariant holds before the first step (total = 0, x = a, y = b gives 0 +
              ab = ab). <strong>Maintenance</strong>: if it holds before a step, it holds after (if y is odd, total + x + 2x·⌊y/2⌋ = total + x·y). <strong>Termination</strong>: when
              the loop stops, the invariant together with the stopping condition (y = 0) gives the result (total = ab).
            </p>
            <p>
              Correctness also needs the loop to stop. That takes a <em>variant</em>: a whole number that decreases at every step and cannot go below zero. For doubling it is y; for
              Euclid it is the smaller number. Robert Floyd (1967) and Tony Hoare (1969) turned these ideas into systematic methods for proving programs correct.
            </p>
          </DeepDive>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="How Many Steps?"
            description={
              <p>
                Correct is not enough; we also want fast. This map runs Euclid’s algorithm on every pair up to N and colours each pair by its number of steps. Tap a cell, or focus the
                map and use the arrow keys, to inspect a pair.
              </p>
            }
          />
          <ClientOnly minHeight={640}>
            <EuclidMapDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            The slowest pairs are consecutive Fibonacci numbers such as 89 and 55, where every quotient is 1. In 1844 Gabriel Lamé proved that this is the worst case, which makes
            Euclid’s algorithm one of the first algorithms to have its running time analysed. How to measure running time in general is the subject of{' '}
            <Link href="/algorithms/measuring-speed" className={LINK}>
              Measuring Speed
            </Link>
            .
          </p>
          <DeepDive title="Lamé’s theorem and the word “algorithm”" accentColor="indigo">
            <p>
              <strong>Lamé (1844).</strong> If Euclid’s algorithm on a ≥ b &gt; 0 takes k steps, then b ≥ F<sub>k+1</sub>, the (k + 1)th Fibonacci number. Working backwards from the
              last step, the remainders are at least 1, 1, 2, 3, 5, …, because each pair satisfies a ≥ b + r. Since F<sub>k+1</sub> grows like φ<sup>k</sup> with φ ≈ 1.618, the number
              of steps is at most about log<sub>φ</sub> b, under five times the number of decimal digits of b. The pairs of consecutive Fibonacci numbers meet the bound exactly. Euclid’s
              algorithm and the golden ratio meet again in <ModuleLink href="/number-theory">Number Theory</ModuleLink>, through continued fractions.
            </p>
            <p>
              <strong>The word.</strong> Muḥammad ibn Mūsā al-Khwārizmī worked in Baghdad in the early ninth century. His book on calculating with the Hindu numerals survives only in a
              twelfth-century Latin translation that begins “Dixit Algorizmi” and is known as <em>Algoritmi de numero Indorum</em>. From his Latinised name came “algorism”, the art of
              reckoning with written digits; the spelling drifted to “algorithm” in the seventeenth century, and the modern meaning, any precise step-by-step procedure, settled in the
              late nineteenth and twentieth centuries.
            </p>
          </DeepDive>
        </section>

        <SummaryCard title="Key Takeaways">
          <ul className="space-y-2 text-sm">
            <li>An algorithm is a finite list of precise steps that always stops with the right answer for every allowed input.</li>
            <li>Euclid’s algorithm replaces (a, b) by (b, a mod b); the gcd never changes, so the last non-zero number is the gcd.</li>
            <li>A loop invariant (true before and after every step) proves correctness; a decreasing whole-number variant proves the loop stops.</li>
            <li>Euclid’s algorithm takes at most about five steps per decimal digit, with consecutive Fibonacci numbers as the worst case (Lamé, 1844).</li>
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">
            See also:{' '}
            <Link href="/algorithms/measuring-speed" className={LINK}>
              Measuring Speed
            </Link>{' '}
            for counting the steps of any algorithm, <ModuleLink href="/number-theory">Number Theory</ModuleLink> for the gcd and continued fractions,{' '}
            <ModuleLink href="/theory-of-computation/what-is-computation">Theory of Computation: What Is Computation?</ModuleLink> for what “mechanical” means precisely, and{' '}
            <ModuleLink href="/proof-techniques">Proof Techniques</ModuleLink> for induction, which invariant proofs rely on.
          </p>
        </SummaryCard>
      </div>
    </AlgorithmsPageLayout>
  );
}
