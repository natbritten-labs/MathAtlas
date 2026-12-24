import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GoldbachConjecturePageLayout } from '@/components/Goldbach/GoldbachConjecturePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Goldbach/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ThreeWays } from '@/components/Goldbach/Three/ThreeWays';
import { LargeEnough } from '@/components/Goldbach/Three/LargeEnough';
import { ClimbTheLadder } from '@/components/Goldbach/Three/ClimbTheLadder';

export const metadata: Metadata = {
  title: 'Three Primes: Vinogradov to Helfgott | Goldbach’s Conjecture | MathAtlas',
  description: 'The weak Goldbach conjecture is proved: count sums of three primes, shrink “large enough” from Borozdkin to Helfgott, and climb a ladder of primes.',
};

export default function ThreePrimesPage() {
  return (
    <GoldbachConjecturePageLayout slug="three-primes">
      <Opening title="Three Primes">
        Allow three primes in place of two and ask only about odd numbers. That is the weak Goldbach conjecture, and it is a theorem. The proof took two lines of attack, one coming down from infinity and one coming up from 7.
      </Opening>

      <Part
        title="Two Against Three"
        intro={<>Plot the ways to use two primes, then the ways to use three. A third prime changes the picture completely.</>}
        demo={<ThreeWays />}
        minHeight={780}
      >
        <Fact kind="Theorem" name="Helfgott, 2013">
          Every odd number greater than 5 is a sum of three primes.
        </Fact>
      </Part>

      <Part
        title="How Large Is Large Enough?"
        intro={<>Ivan Vinogradov proved in 1937 that every sufficiently large odd number works. He gave no usable figure. Others did, and then brought it down.</>}
        demo={<LargeEnough />}
        minHeight={700}
      >
        <Prose>
          Hardy and Littlewood had found the outline in 1923, assuming a form of the generalised Riemann hypothesis. In 1997 Deshouillers, Effinger, te Riele and Zinoviev used that hypothesis to settle every odd number above 5. Vinogradov had removed it for large numbers in 1937. Helfgott removed it for all of them.
        </Prose>
        <Drawer title="What is the status of Helfgott’s proof?">
          <p>Harald Helfgott posted the main papers in 2012 and 2013. The field accepts the result. It has still not appeared in a journal: the first version of a book was accepted for the Annals of Mathematics Studies in 2015, with major revisions optional. He chose to rewrite it and asked for another round of review. As of December 2026 his page lists it as “to appear”, and parts of the new version are still being written.</p>
          <p>In November 2026 Charlie Reams completed a version in the proof language Lean, and Steve Hubbard re-ran the check and compared the statements. It takes two large computations as inputs: a check of zeros of L-functions by David Platt, and the check of even numbers up to 4 × 10<sup>18</sup>. <Link href="/goldbach-conjecture/where-it-stands" className={LINK}>Where It Stands</Link> has the sources.</p>
        </Drawer>
      </Part>

      <Part
        title="Climb From Below"
        intro={<>How do you check odd numbers up to 10<sup>27</sup>? You don’t, one at a time. Build a ladder of primes and lean on the even numbers you have already checked.</>}
        demo={<ClimbTheLadder />}
        minHeight={660}
      >
        <Prose>
          Each rung is a prime. Add every checked even number to it, and you cover a stretch of odd numbers. The next rung only has to start before the stretch runs out.
        </Prose>
      </Part>

      <Closing
        points={[
          'Every odd number above 5 is a sum of three primes. Helfgott proved it in 2013, using Vinogradov’s method.',
          'The proof covers large numbers and a computer covers the rest. The two ranges had to meet.',
          <>A check of even numbers up to 4 × 10<sup>18</sup> covers odd numbers a trillion times larger.</>,
          'None of this shows that two primes are enough for even numbers.',
        ]}
      >
        <Link href="/goldbach-conjecture/the-circle-method" className={LINK}>The Circle Method</Link> for how the proof works, <Link href="/goldbach-conjecture/why-two-is-harder-than-three" className={LINK}>Why Two Is Harder Than Three</Link> for why it stops there, and <ModuleLink href="/riemann-hypothesis/the-family">The Family</ModuleLink> for the generalised Riemann hypothesis.
      </Closing>
    </GoldbachConjecturePageLayout>
  );
}
