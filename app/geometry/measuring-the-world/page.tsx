import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { GeometryPageLayout } from '@/components/Geometry/GeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { HeightsFromTheGround } from '@/components/Geometry/Measuring/HeightsFromTheGround';
import { TheSizeOfTheEarth } from '@/components/Geometry/Measuring/TheSizeOfTheEarth';
import { TriangulationAndTrilateration } from '@/components/Geometry/Measuring/TriangulationAndTrilateration';

export const metadata: Metadata = {
  title: 'Measuring the World | Geometry and Trigonometry | MathAtlas',
  description:
    'Angles reach where tape measures cannot. Find the height of a tower and of a mountain across a lake, the size of the Earth from a shadow as Eratosthenes did, and positions by chains of triangles and by distances to beacons, as satellite navigation does.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function MeasuringTheWorldPage() {
  return (
    <GeometryPageLayout slug="measuring-the-world">
      <PageHeader title="Measuring the World" theme="blue">
        <p>
          A tape measure reaches a few metres; an angle reaches the stars. With a baseline you can walk and angles you
          can sight, trigonometry measures the height of a mountain, the width of a river, the size of the Earth and,
          today, your position from satellites.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Heights from the Ground"
          theme="blue"
          description={
            <p>
              Walk towards the tower and back, and watch the computed height stay put. Then add a reading error and find
              where to stand so it matters least; in the second tab, measure a mountain whose foot you cannot reach.
            </p>
          }
        />
        <HeightsFromTheGround />
        <DeepDive title="Rise over run, and two angles" accentColor="blue">
          <p>
            The tangent of an angle in a right triangle is the side opposite it divided by the side next to it: rise
            over run. Stand d from the foot of a tower, read the angle of elevation θ to its top, and the top is d tan θ
            above your eye. Add the height of your eye:
          </p>
          <p className={FORMULA}>height = eye height + d tan θ</p>
          <p>
            A reading error δ moves the answer by about d sec²θ × δ, and since sec²θ = 1 + tan²θ this is (d² + h′²)δ ÷ d,
            where h′ is the height above your eye. Close in, the d² term is small but the steep sightline sweeps far up
            the tower; far off, the angle is shallow but multiplied by a long distance. The sum is smallest when d = h′,
            an elevation of 45°, and the error there is 2h′δ.
          </p>
          <p>
            When the foot is out of reach, take two sightings d apart on a line towards the top: α from the far station,
            β from the near one. The two right triangles share the height h′, with runs h′ cot α and h′ cot β, and their
            difference is the distance walked: h′ cot α − h′ cot β = d, so
          </p>
          <p className={FORMULA}>h′ = d ÷ (cot α − cot β)</p>
          <p>
            When the angles are nearly equal the denominator is a small difference of two nearly equal numbers, and a
            tiny error in either angle changes it by a large fraction: the answer becomes unreliable. A long baseline
            makes the angles differ more. Surveyors measured mountains this way, from stations many kilometres away.
            The Great Trigonometrical Survey of India computed the height of Peak XV in 1852–56 as 29,002 feet (8,840 m);
            in 1865 it was named Mount Everest after the former Surveyor General George Everest. The survey by China and
            Nepal announced in 2020 gives 8,848.86 m. See also:{' '}
            <Link href="/geometry/solving-triangles" className={LINK}>
              Solving Triangles
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Size of the Earth"
          theme="blue"
          description={
            <p>
              Drag Alexandria round the Earth and watch the shadow angle at the stick match the angle at the centre. Then
              pick a length for the stadion, and switch to the flat Earth to see the assumption the measurement needs.
            </p>
          }
        />
        <TheSizeOfTheEarth />
        <DeepDive title="Eratosthenes, a stick and a well" accentColor="blue">
          <p>
            Eratosthenes of Cyrene (c. 276–194 BCE) was librarian at Alexandria. The fullest account of his measurement
            comes from Cleomedes, writing centuries later. At Syene (modern Aswan), at noon on midsummer’s day, the Sun
            was said to stand overhead, so that it lit a deep well to the bottom. At the same moment a vertical stick at
            Alexandria cast a shadow, whose angle was a fiftieth of a circle, 7.2°. If the Sun’s rays arrive in parallel,
            the line from the Earth’s centre through the stick cuts the ray past its tip and the ray down the well at
            equal alternate angles: the shadow angle is the angle at the centre between the two cities.
          </p>
          <p className={FORMULA}>circumference = 5000 stadia × 360° ÷ 7.2° = 250,000 stadia</p>
          <p>
            He later used 252,000 stadia. The length of his stadion is uncertain. At 157.5 m the answer is 39,375 km,
            1.6% below the true 40,008 km round the poles; at 176 m it is 44,000 km, 10.0% above; at 185 m, 46,250 km,
            15.6% above. So the result was good to within roughly 2% to 16%, depending on the stadion, which is remarkable
            for its inputs: Syene and Alexandria are not exactly on one meridian, Syene is not exactly on the Tropic, and
            the distance came from estimates rather than a survey.
          </p>
          <p>
            The method rests on one assumption: that the Sun is so far away its rays are parallel. Drop it, and the same
            two shadows fit a flat Earth with a Sun about 6,300 km above Syene, since 800 km ÷ tan 7.2° ≈ 6,330 km. Two
            shadows cannot tell the pictures apart; more cities can, because the two models predict different shadows
            far from Syene. Greek astronomers had other reasons to think the Earth round and the Sun distant: Aristotle
            pointed to the round shadow of the Earth on the Moon in an eclipse, and Aristarchus argued that the Sun is
            many times farther away than the Moon.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Triangulation and Trilateration"
          theme="blue"
          description={
            <p>
              Step along the chain of triangles and watch the spread of the far distance grow; drag the baseline short
              and see it grow faster. In the second tab, drag the receiver, add noise or a clock error, then switch on the
              fourth beacon.
            </p>
          }
        />
        <TriangulationAndTrilateration />
        <DeepDive title="Angles or distances" accentColor="blue">
          <p>
            Triangulation measures one length and many angles. A baseline is measured on the ground with great care;
            from its ends a far hilltop is sighted, and the law of sines gives the other two sides of the triangle:
            each side ÷ the sine of the opposite angle is the same for all three. Each new side becomes the base of the
            next triangle. Willebrord Snellius measured an arc of meridian in the Netherlands this way in 1615 and
            published it in 1617 as <em>Eratosthenes Batavus</em>, the Dutch Eratosthenes. The method mapped countries
            for three centuries. Every angle carries a small error and each triangle passes its errors on to the next, so
            the uncertainty grows along the chain, and thin triangles, whose sines change fast, make it grow faster.
          </p>
          <p>
            Trilateration measures distances instead. A distance to a beacon puts you somewhere on a circle round it; two
            circles cross in two points and a third chooses between them. With noisy ranges the circles miss, and least
            squares chooses the point that makes the sum of the squared misfits as small as possible. See also:{' '}
            <Link href="/statistics/regression" className={LINK}>
              Regression
            </Link>
            , where the same idea fits a line.
          </p>
          <p>
            Satellite navigation measures distance by time: each satellite broadcasts when its signal left, and the
            receiver multiplies the delay by the speed of light. The satellites carry atomic clocks; a phone does not. A
            receiver clock wrong by a microsecond makes every range wrong by about 300 m, the same amount for every
            satellite. So the clock error is treated as one more unknown. In space there are three coordinates and the
            clock, four unknowns, and so at least four satellites are needed; in the flat picture here, two coordinates
            and the clock need four beacons, one of them spare.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="list-disc space-y-2 pl-5">
          <li>One angle and a paced distance give a height, height = eye height + d tan θ, most reliably at 45°.</li>
          <li>Two angles from a baseline give a height with the foot out of reach: h′ = d ÷ (cot α − cot β).</li>
          <li>A shadow angle of 7.2° and 5000 stadia gave Eratosthenes the Earth’s circumference, if sunlight is parallel.</li>
          <li>Triangulation chains the law of sines from one baseline; satellite navigation solves distances and a clock error.</li>
        </ul>
      </SummaryCard>
    </GeometryPageLayout>
  );
}
