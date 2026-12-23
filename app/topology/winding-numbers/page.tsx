import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TopologyPageLayout } from '@/components/Topology/TopologyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { DrawAndWind } from '@/components/Topology/WindingNumbers/DrawAndWind';
import { CircleDegree } from '@/components/Topology/WindingNumbers/CircleDegree';
import { PolynomialWinding } from '@/components/Topology/WindingNumbers/PolynomialWinding';

export const metadata: Metadata = {
  title: 'Winding Numbers and Degree | Topology | MathAtlas',
  description:
    'Count exactly how many times a curve you draw goes round a point, read the degree of a map of the circle from its lift, and prove the fundamental theorem of algebra by watching a polynomial wind round zero.',
};

const LINK = 'text-module hover:underline';

export default function WindingNumbersPage() {
  return (
    <TopologyPageLayout slug="winding-numbers">
      <PageHeader title="Winding Numbers and Degree" theme="purple">
        <p>
          Stand at a point of the plane and watch someone walk once round a closed path. Keep turning to face them, and when they get back to the start you have
          turned a whole number of times. That number is the <strong>winding number</strong> of the path round your point. It does not change when the path is
          bent or stretched, so long as it never passes through you, which makes it the simplest invariant in topology that is not just a count of pieces. It
          gives the degree of a map of the circle, the fundamental group of the circle, and one of the shortest proofs that every polynomial has a root.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Draw a Curve, Count the Turns"
          theme="purple"
          description={
            <p>
              Draw any closed curve and drag the yellow point. A ray runs from the point to the right; each crossing counts +1 if the curve passes it
              anticlockwise and −1 if clockwise. The total is the winding number, and every region is shaded by its own.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <DrawAndWind />
        </ClientOnly>
        <DeepDive title="Two definitions that always agree" accentColor="purple">
          <p>
            <strong>By angle.</strong> For a closed curve γ avoiding a point p, follow the angle of γ(t) − p continuously as t runs from start to finish. The
            angle ends where it began up to a multiple of 2π, and the winding number is that multiple. Written as an integral, it is (1/2πi)∮dz/(z − p).
          </p>
          <p>
            <strong>By crossings.</strong> Take any ray from p that meets the curve only at finitely many places where it genuinely crosses. Count the crossings
            with signs. As the ray turns, crossings appear and disappear in pairs of opposite sign, so the total never changes, and it equals the angle count
            because the angle passes the ray’s direction exactly once per crossing. The demo shows both numbers side by side.
          </p>
          <p>
            Crossings make the count exact on a computer: only signs of determinants are needed. A ray through a corner of a polygon needs a rule, and the
            standard one treats a corner on the ray as lying just above it. A curve that crosses the ray at the corner then counts once, and one that only
            touches it counts twice or not at all. The same half-open rule appears in{' '}
            <Link href="/topology/the-jordan-curve-theorem" className={LINK}>
              The Jordan Curve Theorem
            </Link>
            .
          </p>
          <p>
            The winding number is constant on each region the curve cuts out, 0 on the unbounded region, and changes by exactly ±1 when the point crosses the
            curve. Two curves that can be deformed into each other without passing through p have the same winding number round p, which is the starting point
            of{' '}
            <Link href="/topology/homotopy" className={LINK}>
              Homotopy
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Degree of a Map of the Circle"
          theme="purple"
          description={
            <p>
              A continuous map f from the circle S¹ to itself wraps the circle round some whole number of times. Follow the angle of f(e<sup>2πit</sup>)
              continuously as t runs from 0 to 1: this is the <strong>lift</strong>, drawn on the right, and (lift(1) − lift(0))/2π is the{' '}
              <strong>degree</strong>.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <CircleDegree />
        </ClientOnly>
        <DeepDive title="Why the lift exists, and why the degree is a homotopy invariant" accentColor="purple">
          <p>
            The map t ↦ e<sup>it</sup> wraps the real line round the circle, and over any short arc of the circle it is a stack of disjoint copies of the arc.
            So a path in the circle can be lifted to the line one short piece at a time, and the lift is unique once its starting point is chosen. Applying this
            to t ↦ f(e<sup>2πit</sup>) gives the lift in the demo, and because the start and end points of the loop agree, lift(1) − lift(0) is a multiple of
            2π. This is the covering of the circle by the line, the key example in{' '}
            <Link href="/topology/fundamental-group" className={LINK}>
              The Fundamental Group
            </Link>
            .
          </p>
          <p>
            If f changes continuously, its lift changes continuously, so the degree, a whole number that varies continuously, cannot change at all. In the blend
            z<sup>a</sup> + c·z<sup>b</sup> the degree is a while |c| &lt; 1 and b once |c| &gt; 1. It can only switch at |c| = 1, where the formula passes
            through 0 for some z on the circle and stops being a map to the circle: there is no homotopy between the two through maps of the circle. The degree
            classifies maps of the circle completely: two maps S¹ → S¹ are homotopic exactly when they have the same degree.
          </p>
          <p>
            Degree makes sense for maps between any two closed oriented manifolds of the same dimension: count the preimages of a typical point with signs.
            Brouwer set out the theory in 1911 and 1912 and used it to prove his fixed-point theorem and the invariance of dimension; see{' '}
            <Link href="/topology/fixed-points" className={LINK}>
              Fixed Points
            </Link>{' '}
            and{' '}
            <Link href="/topology/strange-spaces" className={LINK}>
              Strange Spaces
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Every Polynomial Has a Root"
          theme="purple"
          description={
            <p>
              Drag the roots of a polynomial and grow the radius r. On the right is the image of the circle |z| = r. For small r it does not go round 0; for large
              r it goes round as many times as the degree. The count can only change when the image passes through 0, and that means a root.
            </p>
          }
        />
        <ClientOnly minHeight={800}>
          <PolynomialWinding />
        </ClientOnly>
        <DeepDive title="The proof, and its history" accentColor="purple">
          <p>
            Let p(z) = z<sup>d</sup> + a<sub>d−1</sub>z<sup>d−1</sup> + … + a<sub>0</sub> with d ≥ 1, and suppose p has no root. Then p maps every circle |z|
            = r into the plane minus 0, and its winding number w(r) round 0 is defined for every r ≥ 0. It varies continuously with r, so it is constant. At r =
            0 the image is the single point p(0) ≠ 0, so w(0) = 0. For large r, p(z) = z<sup>d</sup>(1 + small), and on the circle the small part has modulus
            under 1, so p(z) and z<sup>d</sup> can be joined by straight-line homotopy without passing through 0: w(r) = d. Then 0 = d, a contradiction.
          </p>
          <p>
            The demo does not assume the roots: it computes the winding number from the image curve alone, then locates the radii where it jumps by
            bisection. They land on the distances of the roots from 0, one jump per root. This is the counting half of the argument principle from complex
            analysis: the winding number of f along a closed curve counts the zeros of f inside it (minus the poles, for functions that have them). See{' '}
            <ModuleLink href="/complex-analysis/counting-zeros">Counting Zeros</ModuleLink>.
          </p>
          <p>
            Carl Friedrich Gauss gave a proof of the fundamental theorem of algebra in his doctoral thesis of 1799, criticising earlier attempts by
            d’Alembert, Euler and Lagrange. His proof relied on a fact about how algebraic curves cross a disc that he took as evident; it was first proved in
            full by Alexander Ostrowski in 1920. Gauss gave further proofs in 1816 and a final one in 1849. Jean-Robert Argand published a proof in 1806, in
            the same essay that drew complex numbers as points of a plane, based on the fact that |p| has a minimum and the minimum must be 0. The winding
            argument above is a later, topological form of the same idea that a polynomial of degree d behaves like z<sup>d</sup> far out.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>The winding number of a closed curve round a point counts its net turns; signed crossings of any ray give it exactly.</li>
          <li>It is unchanged by any deformation that keeps away from the point, and it jumps by one when the point crosses the curve.</li>
          <li>The degree of a map of the circle is read from its lift: (lift(1) − lift(0))/2π. Maps of the circle are homotopic exactly when their degrees agree.</li>
          <li>A polynomial of degree d winds a small circle 0 times round 0 and a large one d times, so it must pass through 0 in between: it has a root.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/topology/fundamental-group" className={LINK}>
            The Fundamental Group
          </Link>{' '}
          for the winding number as π₁ of the circle,{' '}
          <Link href="/topology/the-jordan-curve-theorem" className={LINK}>
            The Jordan Curve Theorem
          </Link>{' '}
          for inside and outside, <ModuleLink href="/complex-analysis">Complex Analysis</ModuleLink> for the argument principle, and{' '}
          <ModuleLink href="/algebraic-topology">Algebraic Topology</ModuleLink> for degree in every dimension.
        </p>
      </SummaryCard>
    </TopologyPageLayout>
  );
}
