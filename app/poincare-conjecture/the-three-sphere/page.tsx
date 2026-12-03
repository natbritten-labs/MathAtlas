import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PoincarePageLayout } from '@/components/Poincare/PoincarePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SlicesOfS3 } from '@/components/Poincare/ThreeSphere/SlicesOfS3';
import { FlyThroughS3 } from '@/components/Poincare/ThreeSphere/FlyThroughS3';
import { TwoSolidTori } from '@/components/Poincare/ThreeSphere/TwoSolidTori';

export const metadata: Metadata = {
  title: 'The 3-Sphere | Poincaré Conjecture | MathAtlas',
  description:
    'See the 3-sphere by stereographic projection: slice it into round 2-spheres that fill all of space, fly a ship along a great circle out to infinity and back, turn S³ until a ball turns inside out, and split it into two solid tori along the Clifford torus, with linked core circles.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function TheThreeSpherePage() {
  return (
    <PoincarePageLayout slug="the-three-sphere">
      <PageHeader title="The 3-Sphere" theme="rose">
        <p>
          The 3-sphere S³ is the set of points at distance 1 from the origin in four-dimensional space. We cannot step outside it to look, but we can map it, the way
          a flat map shows the round Earth: stereographic projection lays all of S³ but one point out across ordinary space. Through that map it falls apart into
          nested spheres, and into two linked doughnuts.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Slices of S³"
          theme="rose"
          description={
            <p>
              Drag the height slider, or press Sweep, and watch a slice of S³ grow from a point, swell and balloon off towards infinity; the flat pictures beneath do the
              same with an ordinary sphere. Then tilt the slices so their centres move, and press Fill S³ to see them all at once.
            </p>
          }
        />
        <SlicesOfS3 />
        <DeepDive title="S³ in four dimensions, and the map that shows it" accentColor="rose">
          <p>
            <strong>The 3-sphere.</strong> S³ = {'{'}(w, x, y, z) : w² + x² + y² + z² = 1{'}'} is a three-dimensional space sitting in ℝ⁴, just as the ordinary sphere S²
            is a two-dimensional surface sitting in ℝ³. Cut S² by the planes w = h and you get circles of radius √(1 − h²), from a point at the top, through the equator,
            to a point at the bottom. Cut S³ by the hyperplanes w = h and you get 2-spheres of radius √(1 − h²) in the same way. The demo slices along any direction n in
            the wx-plane, not only along w: the slice n·p = h is still a round 2-sphere of radius √(1 − h²).
          </p>
          <p>
            <strong>Quaternions.</strong> A point of ℝ⁴ can be written as a quaternion w + xi + yj + zk, the number system William Rowan Hamilton found in 1843, with
            i² = j² = k² = ijk = −1. Lengths multiply, |pq| = |p||q|, so the product of two points of S³ is again a point of S³: the 3-sphere is a group, as the unit
            circle is under multiplication of complex numbers. That is rare. Apart from S⁰ (the two points ±1), S¹ and S³ are the only spheres that can be made into
            groups at all, and J. Frank Adams proved in 1960 that only S⁰, S¹, S³ and S⁷ carry even a continuous multiplication with an identity (on S⁷, from the
            octonions, it is not associative). The group structure gives an easy way to move round S³: multiplying every point by a fixed unit quaternion is a rigid
            motion, which the second demo uses.
          </p>
          <p>
            <strong>Stereographic projection.</strong> Draw a straight line in ℝ⁴ from the point −1 = (−1, 0, 0, 0) through a point p of S³, and see where it crosses the
            hyperplane w = 0: at (x, y, z)/(1 + w). Every point except −1 lands somewhere, 1 at the origin, the equator on the unit sphere, and points near −1 far away;
            −1 itself is the point at infinity. Running the map backwards and substituting into n·p = h gives (n₀ + h)|X|² − 2n⃗·X − (n₀ − h) = 0, the equation of a round
            sphere with centre n⃗/(n₀ + h) and radius √(1 − h²)/|n₀ + h|, or of a plane when n₀ + h = 0, which is when the slice passes through −1. That is why every slice
            lands as a round sphere, and why the readouts are exact. The map also preserves angles: near a picture point X every length is stretched by the same factor,
            (1 + |X|²)/2.
          </p>
          <p>
            See also{' '}
            <Link href="/hopf-fibration/stereographic-projection" className={LINK}>
              Stereographic Projection
            </Link>{' '}
            in the Hopf Fibration module.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Fly through S³"
          theme="rose"
          description={
            <p>
              Press Play and follow the ship along a great circle: on the first route it flies off to infinity and comes back from the other side. Then drag the turn
              sliders, or press Turn S³ slowly, and watch a landmark ball balloon as it nears −1 and turn inside out as it passes over it.
            </p>
          }
        />
        <FlyThroughS3 />
        <DeepDive title="Great circles, rigid motions and the point at infinity" accentColor="rose">
          <p>
            <strong>Straight lines in S³.</strong> The shortest paths in S³ are its great circles, where it meets a plane through the origin of ℝ⁴. Each has length 2π.
            Through the unit quaternion q heading in the direction qu, with u a unit pure quaternion (u² = −1), the great circle is t ↦ q·exp(tu) = q(cos t + u sin t),
            and the ship travels it at unit speed. In the picture, a great circle through −1 becomes a straight line through infinity, and any other great circle becomes
            a round circle; the closer it passes to −1, the bigger the circle. The ship’s steady speed in S³ looks like a crawl near the origin and a dash far out, because
            the picture stretches lengths by (1 + |X|²)/2.
          </p>
          <p>
            <strong>Rigid motions.</strong> Left multiplication p ↦ gp by a unit quaternion g preserves lengths, so it moves S³ rigidly, with no point fixed unless g = 1.
            Every rigid motion of S³ that keeps its orientation is p ↦ gph for a pair of unit quaternions g and h, which is why unit quaternions are the natural way to turn
            S³ (and, through p ↦ gpg⁻¹, ordinary three-dimensional space). A ball of radius ρ about a point c is the cap c·p ≥ cos ρ, so its picture is a round sphere
            given by the same formula as a slice. When c comes within ρ of −1 the ball contains the projection point, n₀ + h turns negative, and the picture shows the
            ball as everything outside a sphere: it has not changed in S³, only in the map.
          </p>
          <p>
            <strong>One point at infinity.</strong> Stereographic projection shows that S³ is ordinary space ℝ³ with a single point added at infinity, reached by going out
            in any direction. This is why S³ is simply connected (a loop can be nudged off one point, and then it lives in ℝ³, where it shrinks along straight lines), and
            why it is compact while ℝ³ is not. It is also what makes S³, rather than ℝ³, the natural home for knots: a knot in space is a knot in S³.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Two solid tori make S³"
          theme="rose"
          description={
            <p>
              Slide η to sweep the torus from the z-axis, through the Clifford torus at 45°, to the unit circle; the discs show how each solid torus fills its side.
              Switch on the loop on the torus and set its turns to see how many times it links each core.
            </p>
          }
        />
        <TwoSolidTori />
        <DeepDive title="The simplest Heegaard splitting, and where it leads" accentColor="rose">
          <p>
            <strong>Two solid tori.</strong> Write a point of S³ as a pair of complex numbers (z₁, z₂) with |z₁|² + |z₂|² = 1. The set where |z₁| ≤ |z₂| is a solid torus: for
            each angle of z₂ the allowed values of z₁ fill a disc, so it is a disc times a circle. So is the set where |z₂| ≤ |z₁|, and the two meet along the Clifford torus |z₁| = |z₂| = 1/√2, named after William Kingdon Clifford. On that torus the metric of S³ is
            exactly flat, and the two solid tori are congruent: a rigid motion swapping z₁ and z₂ exchanges them. Their cores, the great circles z₁ = 0 and z₂ = 0, link
            once. A disc that fills one solid torus across (a meridian disc) has as rim a loop that runs once along the other solid torus: the meridian of each is the
            longitude of the other.
          </p>
          <p>
            <strong>Heegaard splittings.</strong> Cutting a closed 3-manifold along a surface into two handlebodies (a ball, a solid torus, a solid pretzel with g holes) is
            called a Heegaard splitting, after Poul Heegaard, who introduced it in his 1898 dissertation. Every closed orientable 3-manifold has one. S³ has the simplest
            possible, two balls glued along a sphere (genus 0, as in{' '}
            <Link href="/poincare-conjecture/the-question" className={LINK}>
              The Question
            </Link>
            ), and the one in this demo, two solid tori (genus 1). The gluing is what matters. Glue the meridian of one solid torus to the longitude of the other and you
            get S³; glue meridian to meridian and you get S² × S¹, which is not simply connected; glue the meridian to a curve that winds p times one way and q times the
            other and you get a lens space, with fundamental group ℤ/p. Those are built in{' '}
            <Link href="/poincare-conjecture/building-three-manifolds" className={LINK}>
              Building 3-Manifolds
            </Link>
            .
          </p>
          <p>
            <strong>Linking.</strong> The linking number of two disjoint closed curves counts how many times one winds round the other. Gauss wrote down an integral for it in
            1833, which the demo evaluates exactly for polygons, segment pair by segment pair. Every pair of disjoint great circles in S³ links once, and the fibres of the
            Hopf map, which fill S³ with great circles, link in pairs; see the{' '}
            <Link href="/hopf-fibration/linked-circles" className={LINK}>
              Hopf Fibration
            </Link>{' '}
            module for the whole fibration.
          </p>
          <p>
            <strong>A shape for the universe.</strong> S³ is also the boundary of the solid ball in ℝ⁴, as the circle bounds a disc. Bernhard Riemann pointed out in 1854
            that space could be unbounded without being infinite, and in 1917 Albert Einstein proposed a static model of the universe in which space is a 3-sphere: finite
            in volume, with no edge, so that a traveller going straight on long enough would come back. Observations so far find space very close to flat, so if it is a
            3-sphere it is a very large one. Whether it is, and which closed 3-manifolds are possible at all, is the question this module follows; see also{' '}
            <Link href="/geometric-flows" className={LINK}>
              Geometric Flows
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="list-disc space-y-2 pl-5">
          <li>S³ is the unit sphere in ℝ⁴, or the unit quaternions, which make it a group.</li>
          <li>Stereographic projection maps S³ minus one point onto all of space, sending round spheres to round spheres or planes.</li>
          <li>Sliced like an onion, S³ is a family of 2-spheres growing from a point and shrinking back to a point at infinity.</li>
          <li>S³ is two solid tori glued along the Clifford torus, meridian to longitude, and their core circles link once.</li>
        </ul>
      </SummaryCard>
    </PoincarePageLayout>
  );
}
