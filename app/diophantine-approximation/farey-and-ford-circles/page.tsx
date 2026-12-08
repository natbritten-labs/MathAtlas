import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { DiophantineApproximationPageLayout } from '@/components/DiophantineApproximation/DiophantineApproximationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { FareyBuilder } from '@/components/DiophantineApproximation/Farey/FareyBuilder';
import { FordCircles } from '@/components/DiophantineApproximation/Farey/FordCircles';
import { SternBrocotPath } from '@/components/DiophantineApproximation/Farey/SternBrocotPath';

export const metadata: Metadata = {
  title: 'Farey Sequences and Ford Circles | Diophantine Approximation | MathAtlas',
  description:
    'Three maps of where the fractions sit: Farey sequences built by mediants, Ford circles that touch but never overlap, magnified around φ, √2 and π to find the convergents, and the Stern–Brocot tree, where the path to a number spells out its continued fraction.',
};

const link = 'text-module hover:underline';

export default function FareyAndFordCirclesPage() {
  return (
    <DiophantineApproximationPageLayout slug="farey-and-ford-circles">
      <PageHeader title="Farey Sequences and Ford Circles" theme="teal">
        <p>
          The fractions are dense: between any two there is another. But they are not spread evenly. Around 1/2 there is a wide gap with nothing of
          small denominator, and the same around every fraction with a small denominator. Three classical pictures show this structure: the Farey
          sequences, the Ford circles and the Stern–Brocot tree. In each of them the good approximations to a number are easy to see.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Farey Sequences"
          theme="teal"
          description={
            <p>
              Fₙ lists the reduced fractions between 0 and 1 with denominator at most n. Raise n one step at a time and watch where the new fractions
              appear: always as the mediant of their two neighbours.
            </p>
          }
        />
        <ClientOnly minHeight={470}>
          <FareyBuilder />
        </ClientOnly>
        <DeepDive title="Mediants and the determinant 1" accentColor="teal">
          <p>
            If a/b &lt; c/d are neighbours in some Farey sequence, then bc − ad = 1. The proof is by induction: the mediant (a + c)/(b + d) satisfies
            b(a + c) − a(b + d) = bc − ad = 1 with its left neighbour, and the same with its right. Conversely, any fraction strictly between a/b and
            c/d has denominator at least b + d, so the mediant is the first to appear between them, at level b + d.
          </p>
          <p>
            The determinant 1 is a statement about approximation. Neighbours a/b and c/d are exactly 1/(bd) apart, and any α between them is within
            1/(bd) of both. Choosing n and the neighbours around α gives a fraction with |α − p/q| &lt; 1/(q(n + 1)), another proof of Dirichlet’s
            theorem from{' '}
            <Link href="/diophantine-approximation/how-close-can-a-fraction-get" className={link}>
              How Close Can a Fraction Get?
            </Link>
            .
          </p>
          <p>
            Counting: Fₙ has 1 + φ(1) + φ(2) + … + φ(n) terms, where φ is Euler’s totient, and this is about 3n²/π². The way the Farey fractions are
            spread is connected to the Riemann hypothesis: Franel and Landau showed in 1924 that a sufficiently strong bound on their deviation from
            even spacing is equivalent to it. See the Riemann Hypothesis module.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Ford Circles"
          theme="teal"
          description={
            <p>
              On each fraction p/q stand a circle of diameter 1/q². Neighbouring Farey fractions get touching circles, and no two circles overlap. Now
              draw a vertical line at α and magnify.
            </p>
          }
        />
        <ClientOnly minHeight={520}>
          <FordCircles />
        </ClientOnly>
        <DeepDive title="Why the circles touch, and what the line finds" accentColor="teal">
          <p>
            The circles of p/q and r/s have radii 1/(2q²) and 1/(2s²), and the square of the distance between their centres minus the square of the sum
            of their radii works out to ((ps − qr)² − 1)/(q²s²). Since ps − qr is a non-zero integer, this is never negative: the circles touch when |ps −
            qr| = 1, which is when the fractions are Farey neighbours, and are disjoint otherwise. Lester Ford published the picture in 1938.
          </p>
          <p>
            The line x = α passes through the circle of p/q exactly when |α − p/q| &lt; 1/(2q²). By Legendre’s criterion from{' '}
            <Link href="/diophantine-approximation/continued-fractions" className={link}>
              Continued Fractions and Best Approximations
            </Link>{' '}
            every such fraction is a convergent, and by Vahlen’s theorem at least one of every two consecutive convergents qualifies. So an irrational
            line pierces infinitely many circles, and each one is a convergent. A rational line x = a/b instead ends up inside the circle of a/b and
            meets no circles of larger denominator: the picture shows again that rationals are poorly approximable by other fractions.
          </p>
          <p>
            Allowing the circles to grow by a factor c, to radius c/(2q²), asks for |α − p/q| &lt; c/(2q²). Hurwitz’s theorem says every irrational line
            still meets infinitely many circles when c = 2/√5, and that c cannot be any smaller, because of the golden ratio; see{' '}
            <Link href="/diophantine-approximation/the-golden-ratio-is-hardest" className={link}>
              The Golden Ratio Is Hardest
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Stern–Brocot Tree"
          theme="teal"
          description={
            <p>
              Start with 1/1 between 0/1 and 1/0, and let every fraction’s two children be mediants with its nearest ancestors. Every positive fraction
              turns up exactly once. Walk down towards a number and count the turns.
            </p>
          }
        />
        <ClientOnly minHeight={520}>
          <SternBrocotPath />
        </ClientOnly>
        <DeepDive title="Paths and continued fractions" accentColor="teal">
          <p>
            The tree was found independently by the mathematician Moritz Stern (1858) and the clockmaker Achille Brocot (1861), who used it to design
            gear trains approximating a given ratio. Every node lies between its nearest left and right ancestors, so searching for α in the tree is a
            binary search that narrows the interval at every step.
          </p>
          <p>
            For α = [a₀; a₁, a₂, …] the path is R<sup>a₀</sup> L<sup>a₁</sup> R<sup>a₂</sup> … The last node of each run is a convergent, and the nodes
            before it in the run are intermediate fractions, among them the semiconvergents. A rational number’s path ends at its own node; an
            irrational number’s path goes on forever, and is its continued fraction written in unary. The tree is also a picture of the 2 × 2 matrices
            with non-negative integer entries and determinant 1: each node is the product of the matrices L = (1 0; 1 1) and R = (1 1; 0 1) along its
            path, and every such matrix is reached exactly once.
          </p>
          <p>
            Long runs are where good approximations come from. π heads right 3 times, left 7 times, right 15 times, left once and then right 292 times,
            gathering ever closer fractions along the way. φ turns at every step and never settles into a run, the reason it is the hardest number to
            approximate.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Farey neighbours a/b &lt; c/d have bc − ad = 1, and the first fraction to appear between them is the mediant (a + c)/(b + d).</li>
          <li>Ford circles of radius 1/(2q²) touch exactly for Farey neighbours and never overlap.</li>
          <li>A vertical line at α passes through the circle of p/q exactly when |α − p/q| &lt; 1/(2q²): those fractions are convergents.</li>
          <li>The path to α in the Stern–Brocot tree, read as runs of right and left turns, is α’s continued fraction.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/diophantine-approximation/continued-fractions" className={link}>
            Continued Fractions and Best Approximations
          </Link>{' '}
          for the convergents and semiconvergents themselves,{' '}
          <Link href="/diophantine-approximation/the-golden-ratio-is-hardest" className={link}>
            The Golden Ratio Is Hardest
          </Link>{' '}
          for why φ stays furthest from the circles, and the Number Theory module for Euler’s totient.
        </p>
      </SummaryCard>
    </DiophantineApproximationPageLayout>
  );
}
