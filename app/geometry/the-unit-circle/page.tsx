import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { GeometryPageLayout } from '@/components/Geometry/GeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ExactValues } from '@/components/Geometry/UnitCircle/ExactValues';
import { RoundTheCircle } from '@/components/Geometry/UnitCircle/RoundTheCircle';
import { WhatARadianIs } from '@/components/Geometry/UnitCircle/WhatARadianIs';

export const metadata: Metadata = {
  title: 'The Unit Circle | Geometry and Trigonometry | MathAtlas',
  description:
    'Sine and cosine are the coordinates of a point going round a circle. Send the point round and watch the sine and cosine curves appear, wrap the radius round the edge to see what a radian is, and find exact values in two special triangles.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function TheUnitCirclePage() {
  return (
    <GeometryPageLayout slug="the-unit-circle">
      <PageHeader title="The Unit Circle" theme="blue">
        <p>
          Trigonometry began with triangles, but its real home is the circle. Put a point on a circle of radius 1 and let
          it go round: its two coordinates are the cosine and the sine of the angle it has turned through. That one picture
          defines them for every angle, not just the ones that fit in a triangle.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Round the Circle"
          theme="blue"
          description={
            <p>
              Drag P round the circle, or press Play, and watch its height trace the sine curve beside it and its
              horizontal position trace the cosine curve below. Keep going past a full turn, or go backwards past 0.
            </p>
          }
        />
        <RoundTheCircle />
        <DeepDive title="From triangles to the circle" accentColor="blue">
          <p>
            In a right triangle with an acute angle θ, sin θ = opposite ÷ hypotenuse and cos θ = adjacent ÷ hypotenuse.
            Similar triangles have the same ratios, so these depend only on θ. Scale the triangle until its hypotenuse is 1
            and put it in the circle with θ at the centre: the adjacent side is the x-coordinate of P and the opposite side
            is the y-coordinate. So for acute angles the circle definition, P = (cos θ, sin θ), agrees with the triangle
            one. But the circle keeps going where the triangle cannot: 120°, 270° or −45° are all directions P can point
            in, and sine and cosine are simply its coordinates there. Since P is on a circle of radius 1, Pythagoras gives
            sin²θ + cos²θ = 1 for every angle.
          </p>
          <p>
            The signs follow from where P is. In the first quadrant both coordinates are positive; in the second, cos θ is
            negative; in the third, both are; in the fourth, sin θ is. Three facts can be read straight off the picture.
            Turning by −θ is the reflection of turning by θ in the x-axis, so cos(−θ) = cos θ and sin(−θ) = −sin θ. A full
            turn brings P back where it was, so sin(θ + 360°) = sin θ and cos(θ + 360°) = cos θ: that is why the curves
            repeat.
          </p>
          <p>
            The word “sine” has a curious history. The usual story, not all of it certain, runs from the Sanskrit jyā, a
            bowstring, borrowed into Arabic as jiba, a word later read as jaib, a fold or pocket, which 12th-century
            translators into Latin rendered as sinus. The ideas are older than the word. Hipparchus, in the 2nd century
            BCE, and Ptolemy, in the Almagest in the 2nd century CE, tabulated chords of circles for astronomy. Indian
            astronomers, Āryabhaṭa among them in 499 CE, tabulated half-chords instead, and half a chord is what we call a
            sine. See also:{' '}
            <Link href="/fourier/epicycles" className={LINK}>
              Epicycles
            </Link>
            , where many points go round many circles at once.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What a Radian Is"
          theme="blue"
          description={
            <p>
              Press Play to wrap the radius round the edge and count how many fit, then change the radius and see that
              nothing about the angles changes. In the second panel, find where sin θ ≈ θ works, and why only in radians.
            </p>
          }
        />
        <WhatARadianIs />
        <DeepDive title="Why radians are the natural unit" accentColor="blue">
          <p>
            A full turn of 360° is a choice. It is traditionally traced to Babylonian astronomy and its counting in base
            60, and 360 divides evenly in many ways, but nothing about a circle picks it out. The radian is the angle whose
            arc is exactly as long as the radius, a choice made by the circle itself. Since a circle’s circumference is 2π
            times its radius, a full turn is 2π radians, so 180° = π radians and one radian is 180°/π ≈ 57.3°. Roger Cotes
            worked with this measure in 1714; the name “radian” first appeared in print in 1873, in examination questions
            set by James Thomson in Belfast, to whom it is credited.
          </p>
          <p>
            Because a radian is a ratio, arc ÷ radius, the formulas for circles become simple. An angle θ in radians cuts
            off an arc and a sector of
          </p>
          <p className={FORMULA}>
            s = rθ &nbsp;&nbsp;and&nbsp;&nbsp; area = ½r<sup>2</sup>θ
          </p>
          <p>
            In degrees the same formulas carry an awkward factor π/180. The small-angle fact sin θ ≈ θ is the same story:
            for a small angle the arc and the half-chord are almost the same length, and the arc is θ only when θ is in
            radians. The error is about θ<sup>2</sup>/6 of the value, a tenth of a per cent at about 4.4°. That is why
            calculus uses radians: the derivative of sin x is cos x only when x is in radians, and in degrees it would be
            (π/180) cos x. See also:{' '}
            <Link href="/differential-calculus/limits" className={LINK}>
              Limits
            </Link>{' '}
            (the squeeze theorem behind sin θ/θ → 1) and{' '}
            <Link href="/differential-calculus/differentiation-rules" className={LINK}>
              Differentiation Rules
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Exact Values"
          theme="blue"
          description={
            <p>
              Resize the two special triangles and read off sine, cosine and tangent of 30°, 45° and 60°. Then tap round
              the circle to see every special angle’s exact coordinates, and turn on the tangent line to see tan θ.
            </p>
          }
        />
        <ExactValues />
        <DeepDive title="Where the exact values come from" accentColor="blue">
          <p>
            Cut a square of side 1 along its diagonal: each half has angles 45°, 45° and 90°, and by Pythagoras its
            hypotenuse is √(1 + 1) = √2. So sin 45° = cos 45° = 1/√2 = √2⁄2. Cut an equilateral triangle of side 2 down the
            middle: each half has angles 30°, 60° and 90°, a short side of 1, a hypotenuse of 2, and a third side of √(4 −
            1) = √3. So sin 30° = ½, cos 30° = √3⁄2, and the same triangle seen from its 60° corner gives sin 60° = √3⁄2 and
            cos 60° = ½.
          </p>
          <p>
            Every other special angle is one of these triangles reflected in an axis, or in both. Reflecting in the
            y-axis takes θ to 180° − θ and changes the sign of the cosine; reflecting in the x-axis takes θ to −θ and
            changes the sign of the sine. So sin 150° = sin 30° = ½ and cos 225° = −cos 45° = −√2⁄2. The tangent is tan θ
            = sin θ ÷ cos θ, the slope of OP. On the circle it is the height at which the line OP meets the tangent line x
            = 1, which is where its name comes from. As θ approaches 90°, OP becomes steeper and that height grows without
            limit; at 90° itself, OP is parallel to the tangent line and tan θ is undefined.
          </p>
          <p>
            Other angles can be reached by combining these: sin 15° = (√6 − √2)/4 follows from 45° − 30° with the
            subtraction formula in{' '}
            <Link href="/geometry/trigonometric-identities" className={LINK}>
              Trigonometric Identities
            </Link>
            . Halving and combining reach angles such as 3° in square roots, but most angles have no such form: sin 1°
            cannot be written with square roots alone, and its exact expression needs cube roots, which is the
            angle-trisection problem in another guise. See also:{' '}
            <Link href="/geometry/constructions" className={LINK}>
              Straightedge and Compass
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>A point on the unit circle at angle θ is (cos θ, sin θ), which defines both for every angle, of any size or sign.</li>
          <li>The signs come from the quadrant, and sin²θ + cos²θ = 1 is Pythagoras on the circle.</li>
          <li>A radian is the angle whose arc equals the radius; a full turn is 2π radians, and sin θ ≈ θ for small θ only in radians.</li>
          <li>Half a square and half an equilateral triangle give the exact values at 30°, 45° and 60°, and reflections give the rest.</li>
        </ul>
      </SummaryCard>
    </GeometryPageLayout>
  );
}
