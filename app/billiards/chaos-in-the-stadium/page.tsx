import React from 'react';
import type { Metadata } from 'next';
import { BilliardsPageLayout } from '@/components/Billiards/BilliardsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TwinBalls } from '@/components/Billiards/Stadium/TwinBalls';
import { ParticleSwarm } from '@/components/Billiards/Stadium/ParticleSwarm';
import { PhasePortrait } from '@/components/Billiards/shared/PhasePortrait';

export const metadata: Metadata = {
  title: 'Chaos in the Stadium | Mathematical Billiards | MathAtlas',
  description:
    'Bunimovich’s stadium and Sinai’s scattering billiard: sensitive dependence on initial conditions, mixing, ergodicity, and the mushroom table whose phase space is split between order and chaos.',
};

export default function ChaosInTheStadiumPage() {
  return (
    <BilliardsPageLayout slug="chaos-in-the-stadium">
      <PageHeader title="Chaos in the Stadium" theme="emerald">
        <p>
          Cut a circle in half and push the halves apart, joining them with straight sides. The rule of
          the game is unchanged, but the order of the last lesson vanishes. Leonid Bunimovich proved in
          the 1970s that this stadium is completely chaotic.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Two Balls, a Billionth Apart"
          theme="emerald"
          description={
            <p>
              Launch two balls whose starting points differ by a billionth of the table’s width. Watch how
              long they stay together in the ellipse, and in the stadium.
            </p>
          }
        />
        <TwinBalls />
        <DeepDive title="Sensitive Dependence" accentColor="emerald">
          <p>
            In the ellipse the two balls drift apart slowly, at a rate proportional to time: they ride
            slightly different caustics, so one gradually gets ahead of the other. In the stadium the
            gap is multiplied by roughly the same factor every unit of time, so a gap of 10⁻⁹ becomes a
            gap the size of the table in a few dozen bounces. On the logarithmic chart that is a
            straight climbing line, whose slope is the <em>Lyapunov exponent</em>.
          </p>
          <p>
            This is why the demo’s floating-point numbers do not matter for the picture but do matter
            for any single path: after a few dozen bounces the computed stadium trajectory has nothing
            to do with the true one from the same starting point. What survives is the statistics,
            which is where the next demo goes.
          </p>
          <p>
            The surprise is where the chaos comes from. Yakov Sinai showed in 1970 that walls curving
            inward (like the central disc of his table) scatter nearby paths apart, and expected
            outward-curving walls to focus them. Bunimovich found that focusing walls cause chaos too,
            provided the beam has room to pass through its focus and spread out again before the next
            bounce. The straight sides of the stadium give it that room.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Mixing"
          theme="emerald"
          description={
            <p>
              Release thousands of balls from one small spot, almost in step. In the ellipse they keep
              their shape for ever. In the stadium they spread until the whole table is evenly grey.
            </p>
          }
        />
        <ParticleSwarm />
        <DeepDive title="Ergodicity and the Gas in a Box" accentColor="emerald">
          <p>
            A billiard is <em>ergodic</em> if almost every single orbit spends time in each region in
            proportion to its size, and <em>mixing</em> if any blob of starting states eventually
            spreads evenly over everything. Sinai’s table and Bunimovich’s stadium are both, along with
            stronger properties.
          </p>
          <p>
            This was the point of Sinai’s work. Boltzmann had assumed in the nineteenth century that a
            gas explores all its possible states evenly, the <em>ergodic hypothesis</em> behind
            statistical mechanics. Sinai’s billiard is a model of two hard discs on a torus, and proving
            that even this tiny gas is ergodic was a breakthrough. For many hard balls the problem took
            decades more; Nándor Simányi proved ergodicity for typical masses and radii in the 2000s.
          </p>
          <p>
            Bunimovich’s mushroom (2001) splits the difference. Balls released in the stem spread
            chaotically, but they can never get into the orderly orbits that circle the cap without
            ever dipping into the stem. One table, two kinds of behaviour, each occupying a region of
            positive size in phase space.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Spray in the Phase Portrait"
          theme="emerald"
          description={
            <p>
              The same portrait as before, for chaotic tables. A single orbit no longer draws a curve; it
              sprays across the whole cylinder. In the mushroom, regular curves and chaotic spray share
              the picture.
            </p>
          }
        />
        <PhasePortrait tables={['stadium', 'sinai', 'mushroom']} />
        <DeepDive title="Quantum Billiards" accentColor="emerald">
          <p>
            Billiards are also the standard test case for <em>quantum chaos</em>: what happens to a
            quantum particle in a box whose classical motion is chaotic. Shnirelman’s theorem says that
            for an ergodic table, almost all high-energy standing waves spread evenly over the table,
            mirroring the even spray in the portrait.
          </p>
          <p>
            Eric Heller noticed in 1984 that some stadium waves are visibly concentrated along unstable
            periodic orbits, which he called <em>scars</em>. Whether every high-energy wave eventually
            spreads out evenly — <em>quantum unique ergodicity</em> — fails for almost every stadium
            shape, as Andrew Hassell proved in 2010, while for other chaotic systems it is still a major open question.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>In the stadium a tiny gap between two balls grows exponentially, a positive Lyapunov exponent.</li>
          <li>Sinai’s dispersing walls and Bunimovich’s focusing-then-spreading walls both produce chaos.</li>
          <li>Chaotic tables are ergodic and mixing: a blob of balls spreads evenly over the table.</li>
          <li>The mushroom table divides its phase space between regular and chaotic orbits.</li>
        </ul>
      </SummaryCard>
    </BilliardsPageLayout>
  );
}
