import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TopologyPageLayout } from '@/components/Topology/TopologyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { InsideOutside } from '@/components/Topology/JordanCurve/InsideOutside';
import { HardToSee } from '@/components/Topology/JordanCurve/HardToSee';
import { HornedSphere } from '@/components/Topology/JordanCurve/HornedSphere';

export const metadata: Metadata = {
  title: 'The Jordan Curve Theorem | Topology | MathAtlas',
  description:
    'Draw a closed curve and decide inside from outside by counting ray crossings, corners included; meet a maze and the Koch snowflake, where the answer is not obvious; and see Alexander’s horned sphere, where the theorem’s stronger form fails in three dimensions.',
};

const LINK = 'text-module hover:underline';

export default function JordanCurveTheoremPage() {
  return (
    <TopologyPageLayout slug="the-jordan-curve-theorem">
      <PageHeader title="The Jordan Curve Theorem" theme="purple">
        <p>
          A <strong>Jordan curve</strong> is a closed curve in the plane that does not cross itself: a continuous loop with no point visited twice. The Jordan
          curve theorem says that every such curve splits the rest of the plane into exactly two connected pieces, a bounded inside and an unbounded outside,
          and that the curve is the boundary of each. It sounds too obvious to need proof. It is not: a continuous curve can be nowhere smooth, infinitely
          long, even of positive area, and the obvious argument does not survive the move to three dimensions.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Inside or Outside, by Parity"
          theme="purple"
          description={
            <p>
              Click to place the corners of a polygon, then test points. The ray from the point crosses the curve an odd number of times exactly when the point
              is inside. Turn the ray, or aim it straight through a corner, and the parity never changes.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <InsideOutside />
        </ClientOnly>
        <DeepDive title="The polygonal proof" accentColor="purple">
          <p>
            For a polygon the theorem has an elementary proof, and the demo runs its main step. Define the parity of a point not on the polygon as the number of
            crossings of a ray from it, mod 2, using a ray that misses every corner (or the half-open rule when it does not). Turning the ray changes the count
            only when the ray sweeps past a corner, and there it changes by 0 or 2. Moving the point along a path that avoids the polygon does not change it
            either. So parity is constant on each connected piece of the complement, and it takes both values (it is 0 far away and 1 just across any edge).
            That gives at least two pieces.
          </p>
          <p>
            For at most two: near any edge, a small region on one side can be joined to the other side of every other edge by following the polygon round, so
            every point of the complement can be joined to a point just beside the polygon, on one of its two sides. Hence exactly two pieces. For a general
            continuous curve one approximates by polygons and needs real care to pass to the limit, which is where the difficulty lies.
          </p>
          <p>
            When the polygon crosses itself, parity still divides the plane, but the regions of odd parity need not form one piece and the winding number takes
            more values; see{' '}
            <Link href="/topology/winding-numbers" className={LINK}>
              Winding Numbers and Degree
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Where the Eye Gives Up"
          theme="purple"
          description={
            <p>
              The wall round a random maze is one simple closed curve, but you cannot see at a glance which side of it a point is on. The Koch snowflake is a
              Jordan curve whose length grows without bound. In both, counting crossings decides at once.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <HardToSee />
        </ClientOnly>
        <DeepDive title="Curves that are hard to be inside" accentColor="purple">
          <p>
            Helge von Koch described his snowflake curve in 1904 as a continuous curve with no tangent anywhere. Each step multiplies the length by 4/3, so the
            limit has infinite length between any two of its points, yet it is the image of a circle under a continuous one-to-one map: a Jordan curve. The area
            inside converges to 8/5 of the starting triangle’s, which the demo checks against the shoelace formula applied to every corner. See{' '}
            <ModuleLink href="/fractals/fractal-geometry">Fractal Geometry</ModuleLink> for its dimension, log 4/log 3.
          </p>
          <p>
            Stranger still, William Fogg Osgood constructed in 1903 a Jordan curve of positive area: the curve itself, not what it encloses, has positive
            two-dimensional measure. Such a curve cannot be drawn in any useful sense, and a proof that it has an inside and an outside cannot rely on looking.
          </p>
          <p>
            Camille Jordan stated and proved the theorem in his <em>Cours d’analyse de l’École polytechnique</em> in 1887. Oswald Veblen, finding the proof
            unconvincing, published one he considered complete in 1905 in the <em>Transactions of the American Mathematical Society</em>, and it was long held that
            Jordan’s argument had a gap. Thomas Hales re-examined it in 2007 and concluded that it is essentially sound. Hales also completed a fully formal, computer-checked proof in the HOL Light system in January 2005, and a team using the Mizar
            system finished another the same year.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Alexander’s Horned Sphere"
          theme="purple"
          description={
            <p>
              In the plane, more is true: Schoenflies showed that the inside of a Jordan curve is always a disc, and a homeomorphism of the whole plane carries the
              curve to a round circle. In space the corresponding statement fails. Alexander’s horned sphere is a sphere in space whose outside is not like the
              outside of a round ball.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <HornedSphere />
        </ClientOnly>
        <DeepDive title="The construction, and what goes wrong in three dimensions" accentColor="purple">
          <p>
            James Waddell Alexander II published the horned sphere in 1924 in the <em>Proceedings of the National Academy of Sciences</em>, in a note titled
            “An example of a simply connected surface bounding a region which is not simply connected”. Start with a ball. Pull out two horns that curve round
            until their tips nearly meet. From each tip grow two smaller horns, so that the new pair at one tip is linked with the new pair at the other, and
            repeat for ever. In the limit the tips close up on a Cantor set of points, and the surface is still homeomorphic to a sphere.
          </p>
          <p>
            The inside of the horned sphere is an honest ball. The outside is not simply connected: the rose loop round the base of a horn cannot be shrunk to
            a point without crossing the surface, because at every stage escaping means slipping through a gap that the next stage clasps shut. The exterior of
            a round sphere has no such loops, so no homeomorphism of space can carry the horned sphere to a round one. This is the failure of the Schoenflies
            theorem in three dimensions. It does hold for spheres that are smooth or polyhedral, and Morton Brown and Barry Mazur proved around 1960 that it
            holds in every dimension for spheres that sit nicely (locally flat) in space.
          </p>
          <p>
            The Jordan–Brouwer separation theorem, the part that says a sphere divides space into two pieces with the sphere as their common boundary, holds
            in every dimension; Brouwer proved it in 1911 with the degree theory of{' '}
            <Link href="/topology/winding-numbers" className={LINK}>
              Winding Numbers and Degree
            </Link>
            . It is the description of the pieces that breaks down. For loops and simple connectivity, see{' '}
            <Link href="/topology/fundamental-group" className={LINK}>
              The Fundamental Group
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A simple closed curve divides the plane into exactly two pieces, inside and outside, and is the boundary of both.</li>
          <li>The parity of the crossings of a ray decides which piece a point is in; a corner on the ray needs a consistent rule, and then any ray agrees.</li>
          <li>The theorem is subtle because continuous curves can be infinitely long (the Koch snowflake) or even have positive area (Osgood, 1903).</li>
          <li>In the plane the inside is always a disc (Schoenflies). In space this fails: the outside of Alexander’s horned sphere (1924) is not simply connected.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/topology/connectedness" className={LINK}>
            Connectedness
          </Link>{' '}
          for what “one piece” means,{' '}
          <Link href="/topology/winding-numbers" className={LINK}>
            Winding Numbers and Degree
          </Link>{' '}
          for counting crossings with signs, <ModuleLink href="/fractals">Fractals</ModuleLink> for the snowflake, and{' '}
          <ModuleLink href="/poincare-conjecture">Poincaré Conjecture</ModuleLink> for what can and cannot happen in three dimensions.
        </p>
      </SummaryCard>
    </TopologyPageLayout>
  );
}
