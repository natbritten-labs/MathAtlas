import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { RelativityPageLayout } from '@/components/Relativity/RelativityPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Relativity/shared/DemoSection';
import { TwinParadoxSimulator } from '@/components/Relativity/Twins/TwinParadoxSimulator';
import { LongestTimeDemo } from '@/components/Relativity/Twins/LongestTimeDemo';
import { RocketTripDemo } from '@/components/Relativity/Twins/RocketTripDemo';
import { SmallUniverseDemo } from '@/components/Relativity/Twins/SmallUniverseDemo';

export const metadata: Metadata = {
  title: 'Time and the Twins | Relativity | MathAtlas',
  description:
    'Set the turning point of the twin paradox and read the birthday letters, hunt for the route that ages most, fly to Andromeda within a lifetime, and send a twin round a closed universe.',
};

export default function TimeAndTheTwinsPage() {
  return (
    <RelativityPageLayout slug="time-and-the-twins">
      <PageHeader title="Time and the Twins" theme="amber">
        <p>
          One twin stays at home. The other flies to a star and back and returns younger. It is not a trick of appearances or of clocks: atomic clocks have made such trips on airliners. Time is something each traveller collects along the way.
        </p>
      </PageHeader>

      <DemoSection title="Letters Between Twins" try="Drag the turning point. Then compare the letters from home with the letters from the traveller." demo={<TwinParadoxSimulator />} minHeight={1100}>
        <Prose>
          The puzzle is supposed to be that motion is relative, so each twin should find the other younger. But only one of them turned round. Coasting out, both really do find the other’s clock slow. The turn is where the symmetry breaks, and anyone
          can tell who made it: the traveller’s coffee spilled.
        </Prose>
        <Prose>
          The letters show the bookkeeping without any argument about distant clocks. Going out at speed v, news arrives slowed by k = √((1 + v)/(1 − v)); coming back it is quicker by the same k. The traveller spends half the trip on each kind of
          news. Home hears the slow kind for much longer, because word of the turn takes years to arrive.
        </Prose>
      </DemoSection>

      <DemoSection title="The Longest Way Is Straight" try="Move the corners to make the clock’s total as large as you can. Then try to make it small." demo={<LongestTimeDemo />} minHeight={900}>
        <TheoremProof
          kind="Theorem"
          name="Longest time"
          accent="amber"
          statement={<>Of all routes from one event to another that stay slower than light, the unaccelerated one takes the most time by its own clock.</>}
        >
          <p>
            Choose the frame in which the straight route is at rest, so it ages the whole coordinate time T. Any other route collects ∫ √(1 − v²/c²) dt over the same T. The square root is at most 1, and equals 1 only while v = 0. So every other route
            falls short.
          </p>
        </TheoremProof>
        <Prose>
          In ordinary geometry the straight line is the shortest. The minus sign in dτ² = dt² − dx²/c² turns that round. The principle outlives flat spacetime: in Einstein’s gravity, a falling stone is also taking the route of longest time between
          nearby events, as{' '}
          <Link href="/relativity/geodesics" className={LINK}>
            Geodesics and Orbits
          </Link>{' '}
          shows.
        </Prose>
      </DemoSection>

      <DemoSection title="Anywhere in a Lifetime" try="Pick a destination and fly. Compare the years aboard with the years at home." demo={<RocketTripDemo />} minHeight={1050}>
        <Formula>
          x = (c²/a)(cosh(aτ/c) − 1), &nbsp; t = (c/a) sinh(aτ/c)
        </Formula>
        <Prose>
          Keep feeling one gravity and your speed creeps up on c without reaching it, while time dilation grows exponentially with the time τ on your own watch. The stars are within reach of a human life. What is out of reach is telling anyone at
          home about it, and the fuel.
        </Prose>
      </DemoSection>

      <DemoSection title="Twins Who Never Turn" try="Change the coasting speed, then drag the cylinder round to follow the flashes." demo={<SmallUniverseDemo />} minHeight={950}>
        <Prose>
          Was acceleration really to blame? Imagine a universe that closes on itself, like a cylinder with space running round it. A twin who coasts straight on comes home without ever turning, and still comes home younger.
        </Prose>
        <Prose>
          Locally, no experiment can tell which twin moves. Globally, one can: send light both ways round and see whether it returns together. The laws are the same for everyone, but the shape of the universe can prefer somebody. No sign that our own
          universe closes on itself has been found.
        </Prose>
        <DeepDive title="So what decides who is younger?" accentColor="amber">
          <p>
            Only the lengths of the two world lines, ∫ dτ along each. In flat, endless spacetime two routes that meet twice cannot both be straight, so somebody must have turned, and the one who did not is older. On a cylinder there are several
            straight routes between the same two events, one for each number of times round, and they have different lengths.
          </p>
          <p>
            Acceleration does not itself slow a good clock. Muons held in a ring at CERN, feeling some 10<sup>18</sup> g, lived exactly as long as their speed alone predicts (J. Bailey and colleagues, 1977). The geometry of closed surfaces is the
            subject of <ModuleLink href="/differential-geometry">Differential Geometry</ModuleLink>.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>The twin who took the bent route through spacetime is younger. Everyone agrees about it.</li>
          <li>Between two events, the unaccelerated route takes the most time.</li>
          <li>Steady acceleration makes any distance crossable in decades of the traveller’s own time.</li>
          <li>In a closed universe even coasting twins can differ: the length of the world line decides, not the engine.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/relativity/tests-of-relativity" className={LINK}>
            Tests of Relativity
          </Link>{' '}
          for clocks that really made the trip.
        </p>
      </SummaryCard>
    </RelativityPageLayout>
  );
}
