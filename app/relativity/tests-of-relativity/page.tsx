import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { RelativityPageLayout } from '@/components/Relativity/RelativityPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Relativity/shared/DemoSection';
import { GpsDemo } from '@/components/Relativity/Tests/GpsDemo';
import { HafeleKeatingDemo } from '@/components/Relativity/Tests/HafeleKeatingDemo';
import { MuonDecayDemo } from '@/components/Relativity/Tests/MuonDecayDemo';
import { ShapiroTimeDelay } from '@/components/Relativity/Tests/ShapiroTimeDelay';
import { GyroscopeDemo } from '@/components/Relativity/Tests/GyroscopeDemo';

export const metadata: Metadata = {
  title: 'Tests of Relativity | Relativity | MathAtlas',
  description:
    'Set the clock of a GPS satellite, fly an atomic clock round the world both ways, count muons on a mountain, time radar echoes past the Sun, and send a gyroscope into orbit for a year.',
};

export default function TestsOfRelativityPage() {
  return (
    <RelativityPageLayout slug="tests-of-relativity">
      <PageHeader title="Tests of Relativity" theme="amber">
        <p>Relativity has been tested on mountains, in airliners, in orbit and across the solar system. In each demo you can switch part of the theory off and see the prediction miss.</p>
      </PageHeader>

      <DemoSection title="The Clocks Overhead" try="Slow the satellite’s clock down in the factory until it keeps step with the ground. Then change its orbit." demo={<GpsDemo />} minHeight={1100}>
        <TheoremProof
          kind="Theorem"
          name="Where the two effects cancel"
          accent="amber"
          statement={<>A clock in a circular orbit of radius r keeps time with one on the ground, at radius R, when r = 3R/2 (leaving out the Earth’s rotation and its slight flattening).</>}
        >
          <p>
            Height makes the orbiting clock fast by the fraction GM/Rc² − GM/rc². Speed makes it slow by v²/2c², and in a circular orbit v² = GM/r.
          </p>
          <p>
            Together: (GM/c²)(1/R − 1/r − 1/2r) = (GM/c²)(1/R − 3/2r). This is zero when r = 3R/2. Closer in, speed wins; farther out, gravity does.
          </p>
        </TheoremProof>
        <Prose>
          A GPS receiver compares the times on signals from at least four satellites, and one microsecond means 300 metres. You will often read that without relativity your position would drift by 11 kilometres a day. The distances would, but every satellite would
          err by the same amount, and a receiver solves for a shared clock error anyway. What would really fail is GPS time, which runs power grids and mobile networks. The designers were cautious enough to fit the first test satellite with a caesium clock, launched in 1977, with a
          switch, and flew it for about three weeks uncorrected. Its clock ran fast just as predicted.
        </Prose>
      </DemoSection>

      <DemoSection title="Round the World Twice" try="Fly the clock west, then east, at the same speed and height. Why are the answers so different?" demo={<HafeleKeatingDemo />} minHeight={1050}>
        <Prose>
          In October 1971 Joseph Hafele and Richard Keating bought seats for four atomic clocks on scheduled flights and went round the world in both directions. The surprise is the sign for the westward trip. A clock at the airport is not at rest. It is carried
          round by the Earth, and is therefore moving in a circle just as the plane is.
        </Prose>
      </DemoSection>

      <DemoSection title="Muons in the Rain" try="Without relativity, few muons live long enough to reach the ground. Switch it on, and compare the two points of view." demo={<MuonDecayDemo />} minHeight={1050}>
        <Formula>
          survivors = e<sup>−t/γτ</sup>, with τ = 2.2 μs
        </Formula>
        <Prose>
          Cosmic rays strike the upper air and make muons, which fall apart after a couple of microseconds. About one goes through your thumbnail every minute. Each of them owes its arrival to{' '}
          <Link href="/relativity/speed-of-light" className={LINK}>
            time dilation
          </Link>
          . In 1977, muons stored in a ring at CERN at 99.94% of the speed of light were found to live 29 times as long as muons at rest, as predicted to one part in a thousand, though they were being turned with an acceleration of about 10<sup>18</sup> g.
        </Prose>
      </DemoSection>

      <DemoSection title="Late Echoes" try="Drag the ring sideways to the day the planet passes behind the Sun. Then pull it up, adding curved space, until your delay fits." demo={<ShapiroTimeDelay />} minHeight={1000}>
        <Formula>
          delay ≈ (4GM/c³) ln(4 r<sub>E</sub> r<sub>P</sub> / b²)
        </Formula>
        <Prose>
          Here r<sub>E</sub> and r<sub>P</sub> are the distances of the Earth and the planet from the Sun, and b is how close to the Sun’s centre the signal passes. A ray of light always goes at c past anyone it passes. But near the Sun clocks run slowly and
          distances are longer than they look on the map, so by the Earth’s clocks the trip takes longer. As with the{' '}
          <Link href="/relativity/gravity-bends-light" className={LINK}>
            bending of light
          </Link>
          , each half of the metric contributes half.
        </Prose>
      </DemoSection>

      <DemoSection title="A Gyroscope for a Year" try="Watch the axis drift for a year. Then stop the Earth’s rotation, and switch curved space off." demo={<GyroscopeDemo />} minHeight={1050}>
        <Prose>
          A spinning gyroscope keeps its direction. It is the arrow carried round a loop in{' '}
          <Link href="/relativity/curved-spacetime" className={LINK}>
            Curved Spacetime
          </Link>
          , and after a year of loops it points somewhere else. The mission was first proposed around 1960 and launched in 2004. Its quartz balls were among the roundest objects ever made, cooled with liquid helium. Unexpected electric patches on them disturbed the
          data, so the drag of the Earth’s spin was finally confirmed to 19%, less sharply than hoped.
        </Prose>
        <DeepDive title="How well is it known by now?" accentColor="amber">
          <p>
            Two neutron stars that orbit each other in 2.4 hours, the double pulsar found in 2003, test many of these effects at once and with far stronger gravity. After sixteen years of timing, Michael Kramer and colleagues reported in 2021 that the
            orbit loses energy to gravitational waves as predicted, to about one part in 10,000.
          </p>
          <p>
            No test so far has contradicted general relativity. Even so, it is not expected to be the last word: it does not fit with quantum theory, as <ModuleLink href="/loop-quantum-gravity">Loop Quantum Gravity</ModuleLink> explains.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Satellite clocks gain about 38 μs a day: 46 from height, less 7 from speed.</li>
          <li>Which clock ages less depends on the whole path it takes, the Earth’s own rotation included.</li>
          <li>Echoes past the Sun and drifting gyroscopes show that space is curved as well as time.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/relativity/time-and-the-twins" className={LINK}>
            Time and the Twins
          </Link>{' '}
          for clocks on journeys,{' '}
          <Link href="/relativity/equivalence-principle" className={LINK}>
            The Equivalence Principle
          </Link>{' '}
          for light weighed in a tower, and{' '}
          <Link href="/relativity/geodesics" className={LINK}>
            Geodesics and Orbits
          </Link>{' '}
          for Mercury.
        </p>
      </SummaryCard>
    </RelativityPageLayout>
  );
}
