import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { GeometryPageLayout } from '@/components/Geometry/GeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { LawOfSines } from '@/components/Geometry/Triangles/LawOfSines';
import { LawOfCosines } from '@/components/Geometry/Triangles/LawOfCosines';
import { SolveIt } from '@/components/Geometry/Triangles/SolveIt';

export const metadata: Metadata = {
  title: 'Solving Triangles | Geometry and Trigonometry | MathAtlas',
  description:
    'Three facts fix a triangle, and the law of sines and the law of cosines find the rest. Drag a triangle inside its circle, open an angle between squares, and solve any triangle step by step, including the SSA case with two answers.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function SolvingTrianglesPage() {
  return (
    <GeometryPageLayout slug="solving-triangles">
      <PageHeader title="Solving Triangles" theme="blue">
        <p>
          Three facts about a triangle fix it, as compass and ruler showed in the congruence lesson. Two laws turn those
          three facts into the other three numbers: the law of sines and the law of cosines. Together they let a
          surveyor, a navigator or an engineer find any side or angle they cannot measure directly.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Law of Sines"
          theme="blue"
          description={
            <p>
              Drag the corners anywhere and watch the three ratios side ÷ sine of the opposite angle stay equal to the
              circle’s diameter. Press “Show why” for the proof, then make A obtuse.
            </p>
          }
        />
        <LawOfSines />
        <DeepDive title="Why every ratio is the diameter" accentColor="blue">
          <p>
            In any triangle the sides are in proportion to the sines of the opposite angles, and the common ratio is the
            diameter of the circle through the three corners:
          </p>
          <p className={FORMULA}>a ÷ sin A = b ÷ sin B = c ÷ sin C = 2R</p>
          <p>
            The proof is in the figure. Draw the diameter from B through the centre O to the far side of the circle,
            B′. The triangle BCB′ has a right angle at C, because an angle in a semicircle is a right angle. The angle
            at B′ stands on the same arc BC as the angle at A, so the two are equal (the inscribed angle theorem); if A
            is obtuse, B′ is on the other side of BC and its angle is 180° − A, which has the same sine. In the
            right-angled triangle BCB′, the side BC opposite B′ is the hypotenuse BB′ times the sine of the angle at
            B′, so a = 2R sin A. The same argument from A or from C gives the other two. If A is a right angle, BC is
            itself a diameter and a = 2R directly. See also:{' '}
            <Link href="/geometry/circles" className={LINK}>
              Circles
            </Link>
            .
          </p>
          <p>
            The rule was known in some form before the thirteenth century, but Nasir al-Din al-Tusi (13th century)
            set out plane and spherical trigonometry as a subject in its own right, and is credited with the law of
            sines for plane triangles. Since sine grows from 0° to 90°, and a triangle has at most one obtuse angle, which is then its
            largest, the longest side is always opposite the largest angle.
          </p>
          <p>
            The law gives ratios, not lengths. Three angles fix the three sines, and so the shape, but every enlargement
            has the same angles: one length is needed before anything can be measured. That is why the surveyor always
            starts with a measured baseline.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Law of Cosines"
          theme="blue"
          description={
            <p>
              Open and close the angle C and watch the two amber rectangles: they are what c² lacks compared with a² +
              b², and they vanish at 90°. Then find an angle from three sides.
            </p>
          }
        />
        <LawOfCosines />
        <DeepDive title="Pythagoras corrected" accentColor="blue">
          <p>
            Pythagoras’ theorem holds only when C is a right angle. For any other angle there is a correction, and it
            depends on how far C is from 90°:
          </p>
          <p className={FORMULA}>c² = a² + b² − 2ab cos C</p>
          <p>
            Euclid has it without cosines, as two propositions of Book II of the <em>Elements</em>: II.12 for an obtuse
            angle, where the square on the side opposite it exceeds the other two squares by twice a rectangle, and
            II.13 for an acute angle, where it falls short by the same. The rectangle has one side a and the other
            the distance from C to the foot of the altitude from A, which is b cos C: so its area is ab cos C. The
            demo draws all three altitudes. Each cuts a square in two, and the six pieces match in pairs, the pair
            next to C having area ab cos C, the pair next to B ac cos B and the pair next to A bc cos A. Adding up,
            c² is a² + b² with the two pieces next to C taken away. When C is obtuse, cos C is negative, the foot
            falls outside the side, and the pieces are added instead. See also:{' '}
            <Link href="/geometry/pythagoras" className={LINK}>
              Pythagoras’ Theorem
            </Link>
            .
          </p>
          <p>
            Jamshīd al-Kāshī, in the fifteenth century, gave the law in trigonometric form,
            and in France it is still called al-Kashi’s theorem. Turned round, it gives an angle from three sides:
            cos C = (a² + b² − c²) ÷ 2ab. The sign of a² + b² − c² alone says whether C is acute, right or obtuse.
          </p>
          <p>
            Which law to use? The law of cosines needs an angle with both its sides known (SAS) or all three sides
            (SSS). The law of sines needs a side and the angle opposite it, which ASA and AAS supply once the angles
            are made to add to 180°. SSA can use the law of sines too, but must check for a second answer.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Solve It"
          theme="blue"
          description={
            <p>
              Choose what you know, set it with the sliders, and read how the rest is found, step by step. In SSA, slide
              side a and watch the number of triangles go from none to one to two and back to one.
            </p>
          }
        />
        <SolveIt />
        <DeepDive title="Which facts solve a triangle" accentColor="blue">
          <p>
            The congruence lesson found that SSS, SAS, ASA and AAS each fix a triangle, and the two laws then find the
            other three numbers. SSA is different. Given A, the side b next to it and the side a opposite it, the law
            of sines gives sin B = b sin A ÷ a, and an acute angle and an obtuse angle share every sine. With h = b sin
            A, the height of C above the other arm: if a is less than h there is no triangle; if a = h there is one,
            with a right angle at B; if a is between h and b there are two; and if a is at least b there is one, since
            the obtuse choice would leave nothing for C. If A is 90° or more, a must be longer than b, and then there
            is one. AAA cannot be solved for lengths at all: it fixes only the shape. See also:{' '}
            <Link href="/geometry/congruence-and-similarity" className={LINK}>
              Congruence and Similarity
            </Link>
            .
          </p>
          <p>
            Heron of Alexandria (1st century CE) gave the area from the three sides alone in his <em>Metrica</em>:
          </p>
          <p className={FORMULA}>area = √(s(s − a)(s − b)(s − c)), with s = ½(a + b + c)</p>
          <p>
            It agrees with ½ab sin C, the base times half the height, for every triangle. A computer needs some care
            with both laws. For a very thin triangle, s − a can be a small difference of large numbers and lose its
            digits, so a stable rearrangement of Heron’s formula, which sorts the sides first, is used here. And an
            angle near 0° should not be found as the arccos of a number very close to 1: cos changes so little near 0°
            that the last digits of the number decide the angle. Finding the angle from both its sine and its cosine
            together avoids the problem, and that is what this page does.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="list-disc space-y-2 pl-5">
          <li>Law of sines: a ÷ sin A = b ÷ sin B = c ÷ sin C, and each equals the circle’s diameter 2R.</li>
          <li>Law of cosines: c² = a² + b² − 2ab cos C, which is Pythagoras when C = 90°.</li>
          <li>SSS, SAS, ASA and AAS give one triangle; SSA can give none, one or two.</li>
          <li>Heron’s formula finds the area from the three sides alone, and agrees with ½ab sin C.</li>
        </ul>
      </SummaryCard>
    </GeometryPageLayout>
  );
}
