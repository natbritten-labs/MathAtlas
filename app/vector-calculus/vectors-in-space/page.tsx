import React from 'react';
import type { Metadata } from 'next';
import { VectorCalculusPageLayout } from '@/components/Calculus/Vector/VectorCalculusPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { DotProduct } from '@/components/Calculus/Vector/Vectors/DotProduct';
import { CrossProduct } from '@/components/Calculus/Vector/Vectors/CrossProduct';
import { LinesAndPlanes } from '@/components/Calculus/Vector/Vectors/LinesAndPlanes';

export const metadata: Metadata = {
  title: 'Vectors in Space | Vector Calculus | MathAtlas',
  description:
    'Interactive 3D vectors: the dot product as alignment and projection, the cross product as oriented area and the right-hand rule, the triple product as volume, and the equations of lines and planes in space.',
};

export default function VectorsInSpacePage() {
  return (
    <VectorCalculusPageLayout slug="vectors-in-space">
      <PageHeader title="Vectors in Space" theme="purple">
        <p>
          An arrow in space is three numbers. Two ways of multiplying arrows turn those numbers into
          geometry: the dot product measures how much two arrows agree, and the cross product builds a
          third arrow standing perpendicular to both. With them, lines and planes in space become single
          equations you can solve.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Dot Product"
          theme="purple"
          description={
            <p>
              Drag the tips of u and v. Watch the shadow of v on the line of u, and see the same number come
              out of two very different recipes.
            </p>
          }
        />
        <DotProduct />
        <DeepDive title="Why the Two Formulas Agree" accentColor="purple">
          <p>
            The dot product of u = (u₁, u₂, u₃) and v = (v₁, v₂, v₃) is u·v = u₁v₁ + u₂v₂ + u₃v₃. It is
            symmetric, it distributes over addition, and u·u = |u|². The law of cosines applied to the
            triangle with sides u, v and v − u says |v − u|² = |u|² + |v|² − 2|u||v| cos θ. Expanding the left
            side with the dot product gives |u|² + |v|² − 2 u·v. Compare the two: u·v = |u||v| cos θ.
          </p>
          <p>
            So the sign of u·v tells you the kind of angle at a glance: positive for acute, zero for a right
            angle, negative for obtuse. The scalar projection comp<sub>u</sub> v = u·v/|u| is the signed length of the
            shadow of v on the line of u, and the vector projection proj<sub>u</sub> v = (u·v/|u|²) u is that shadow as
            an arrow. Subtracting it leaves the part of v perpendicular to u, the basic step of the
            Gram–Schmidt process.
          </p>
          <p>
            Physics uses the dot product for work. A constant force F pushing an object through a
            displacement d does work W = F·d = |F||d| cos θ. Only the component of the force along the motion
            counts: pulling a sledge with a rope at 30° to the ground does work |F||d| cos 30°, and a force
            perpendicular to the motion, like the tension in a string whirling a stone in a circle, does no
            work at all.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Cross Product"
          theme="purple"
          description={
            <p>
              u × v stands perpendicular to u and v, as long as the area of the parallelogram they span. Swap
              them to flip it, and add a third vector w to measure a volume.
            </p>
          }
        />
        <CrossProduct />
        <DeepDive title="Area, Orientation and Volume" accentColor="purple">
          <p>
            The cross product is u × v = (u₂v₃ − u₃v₂, u₃v₁ − u₁v₃, u₁v₂ − u₂v₁), most easily remembered as the
            determinant with rows i j k, u and v, expanded along the first row. A direct calculation shows
            u·(u × v) = 0 and v·(u × v) = 0, so it is perpendicular to both, and that |u × v|² = |u|²|v|² −
            (u·v)², which is |u|²|v|²(1 − cos²θ). Hence |u × v| = |u||v| sin θ: base |u| times height |v| sin θ,
            the area of the parallelogram.
          </p>
          <p>
            Two arrows are perpendicular to the parallelogram; the formula picks the one given by the right-hand
            rule, so that i × j = k. Swapping the rows of a determinant changes its sign, so v × u = −(u × v):
            the cross product is anticommutative, and u × u = 0. It is also not associative: (i × i) × j = 0 but
            i × (i × j) = −j.
          </p>
          <p>
            The scalar triple product w·(u × v) is the determinant with rows u, v, w. Its absolute value is
            the volume of the parallelepiped on u, v and w (base area |u × v| times height |w| |cos φ|, where
            φ is the angle between w and u × v), and its sign says whether u, v, w is right-handed. It is zero
            exactly when the three vectors lie in one plane. In physics the cross product gives torque r × F
            and angular momentum r × p, quantities that have an axis as well as a size.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Lines and Planes"
          theme="purple"
          description={
            <p>
              A plane is a point and a normal; a line is a point and a direction. Move them and watch where
              the line breaks through, and how far the green point is from the plane.
            </p>
          }
        />
        <LinesAndPlanes />
        <DeepDive title="One Equation for a Plane" accentColor="purple">
          <p>
            A point X lies on the plane through P₀ with normal n exactly when X − P₀ is perpendicular to n:
            n·(X − P₀) = 0. Writing n = (a, b, c) and X = (x, y, z) gives the familiar a x + b y + c z = d with
            d = n·P₀. The coefficients of x, y and z are a normal vector, so you can read the plane’s tilt
            straight off its equation, and two planes are parallel when their normals are.
          </p>
          <p>
            A line needs a point Q and a direction d: r(t) = Q + t d, or in coordinates x = q₁ + d₁t, y = q₂ +
            d₂t, z = q₃ + d₃t. Substituting into the plane’s equation leaves one linear equation in t,
            n·(Q − P₀) + t n·d = 0. If n·d ≠ 0 it has exactly one solution. If n·d = 0 the line is parallel
            to the plane, and either every t works (the line lies in the plane) or none does.
          </p>
          <p>
            The distance from X to the plane is the length of the shadow of X − P₀ on the normal:
            |n·(X − P₀)|/|n|. Dividing by |n| makes the answer independent of how long a normal you chose. The
            same idea, a projection onto a well-chosen direction, gives the distance between two skew lines:
            project the vector joining them onto the cross product of their directions.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>u·v = u₁v₁ + u₂v₂ + u₃v₃ = |u||v| cos θ, so its sign tells acute, right or obtuse.</li>
          <li>u × v is perpendicular to u and v, with length equal to the area of their parallelogram.</li>
          <li>The triple product w·(u × v) is the signed volume of the parallelepiped on u, v and w.</li>
          <li>A plane is n·(X − P₀) = 0, and the distance to it is |n·(X − P₀)|/|n|.</li>
        </ul>
      </SummaryCard>
    </VectorCalculusPageLayout>
  );
}
