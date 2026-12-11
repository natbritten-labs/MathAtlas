import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PoincarePageLayout } from '@/components/Poincare/PoincarePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FlatWorldWalk } from '@/components/Poincare/Manifolds/FlatWorldWalk';
import { MapsOfARoundWorld } from '@/components/Poincare/Manifolds/MapsOfARoundWorld';
import { IsItAManifold } from '@/components/Poincare/Manifolds/IsItAManifold';

export const metadata: Metadata = {
  title: 'Manifolds | Poincaré Conjecture | MathAtlas',
  description:
    'Walk through a flat torus, Klein bottle and projective plane and see copies of the world, and yourself, in every direction; map a sphere with stereographic charts and watch one map fail at its pole; and tap points on curves and surfaces to test whether they look like ordinary space.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function ManifoldsPage() {
  return (
    <PoincarePageLayout slug="manifolds">
      <PageHeader title="Manifolds" theme="rose">
        <p>
          A manifold is a space that looks like ordinary space near every point, the way the Earth looks flat to someone standing on it, though overall it may be curved
          or joined up in surprising ways. Living inside one, you can only learn its shape by exploring: walk far enough and you may come back from the other side, or
          come back mirror-reversed. Poincaré’s question is about three-dimensional manifolds, so here is what the word means.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Walk in a flat world"
          theme="rose"
          description={
            <p>
              Pick a world and press Walk, or tap to send the walker somewhere, and watch where it comes back in. The second picture shows what the walker would see:
              copies of the room in every direction, mirror images in the Klein bottle, and its own back in the distance.
            </p>
          }
        />
        <FlatWorldWalk />
        <DeepDive title="What a manifold is" accentColor="rose">
          <p>
            <strong>The definition.</strong> An n-dimensional manifold (an n-manifold) is a space in which every point has a neighbourhood that is homeomorphic to ℝⁿ:
            there is a continuous, one-to-one correspondence with a continuous inverse between a small patch round the point and ordinary n-dimensional space. A curve
            such as a circle is a 1-manifold; a surface such as a sphere, a torus or the Klein bottle is a 2-manifold. Two technical conditions are added to rule out
            pathological examples: the space must be Hausdorff (two different points have disjoint neighbourhoods) and second countable (it can be covered by countably
            many patches). Neither matters for anything on this page.
          </p>
          <p>
            <strong>Closed manifolds.</strong> A manifold is closed if it is compact (finite in extent, in a precise sense) and has no edge. The sphere, the torus and the
            Klein bottle are closed; the plane is not compact, and a disc has an edge, its boundary circle, where it looks like a half-plane rather than a plane. Spaces
            with such edge points are called manifolds with boundary. The worlds above are made by gluing the edges of a square, which removes the edges: every point of
            the torus, even a corner of the square, has a whole flat neighbourhood round it, made of pieces from different parts of the square. The cylinder keeps its
            walls, so it is a manifold with boundary.
          </p>
          <p>
            <strong>Dimension is well defined.</strong> Could a space look like ℝ² near one point and ℝ³ near another, or be a 2-manifold and a 3-manifold at once? No.
            L. E. J. Brouwer’s invariance of domain theorem says that a one-to-one continuous map from an open set of ℝⁿ into ℝⁿ has an open image, and it follows that
            ℝᵐ and ℝⁿ are not homeomorphic unless m = n. So the number of coordinates a patch needs, the dimension, is a property of the space itself.
          </p>
          <p>
            <strong>The view from inside.</strong> The second picture is the unwrapped plane: every walk in the world is a straight line there, and the world is the plane
            with points identified whenever they are copies of each other. For the torus and the Klein bottle this is the universal cover, a tool that returns in{' '}
            <Link href="/poincare-conjecture/the-fundamental-group" className={LINK}>
              The Fundamental Group
            </Link>
            . A walk that comes home mirror-reversed is the sign of a non-orientable manifold. The flat projective plane drawn here has two exceptional points, the two
            pairs of glued corners, where the angles add up to 180° instead of 360°; it is still a manifold there, only not flat. A perfectly round projective plane can
            be made from a sphere by gluing opposite points.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Maps of a round world"
          theme="rose"
          description={
            <p>
              Drag the point on the globe or on either map, and push it towards a pole to see that pole’s map stretch without limit. Shrink the maps with the slider
              until they no longer cover the sphere, then switch to six hemisphere charts.
            </p>
          }
        />
        <MapsOfARoundWorld />
        <DeepDive title="Charts, atlases and smooth manifolds" accentColor="rose">
          <p>
            <strong>Charts and atlases.</strong> A chart on a manifold is a patch together with a homeomorphism from it onto an open set of ℝⁿ: a flat map of part of the
            space, giving every point in the patch n coordinates. An atlas is a collection of charts that covers the whole manifold. Where two charts overlap, a point
            gets two sets of coordinates, and the rule converting one into the other is the transition map. For the north and south stereographic maps of the unit
            sphere the transition map sends (u, v) to (u, v)/(u² + v²); writing z = u + iv it is z ↦ 1/z̄, an inversion in the unit circle. That is why the square grid
            becomes circles through the centre on the other map.
          </p>
          <p>
            <strong>Why one chart is never enough for a sphere.</strong> A single chart would be a homeomorphism from the whole sphere onto an open set of the plane. The
            sphere is compact, so its image would be compact too, hence closed and bounded; but a non-empty open set of the plane that is also closed is the whole plane,
            which is not bounded. So every atlas of the sphere has at least two charts, and two are enough, as the stereographic maps show. The same argument shows that
            no closed manifold can be mapped by one chart.
          </p>
          <p>
            <strong>Smooth manifolds.</strong> When all the transition maps of an atlas can be differentiated as often as we like, the atlas makes the manifold a smooth
            manifold, and calculus works on it: velocities, curvature and, later in this module, Ricci flow. Inversion is smooth away from 0, which is exactly the overlap,
            so the two stereographic maps make the sphere a smooth manifold; replacing the south map by its mirror image turns the transition into z ↦ 1/z, and the sphere
            into the Riemann sphere of complex analysis. The hemisphere charts give the same smooth structure.
          </p>
          <p>
            <strong>History.</strong> Bernhard Riemann introduced the idea of a manifold, a space of any number of dimensions described locally by coordinates, in his
            Habilitation lecture at Göttingen in 1854, “On the hypotheses which lie at the foundations of geometry”; it was published in 1868, after his death. The
            modern definition by charts took shape in the early twentieth century, notably in Hermann Weyl’s 1913 book on Riemann surfaces. See also{' '}
            <Link href="/differential-geometry" className={LINK}>
              Differential Geometry
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Is it a manifold?"
          theme="rose"
          description={
            <p>
              Pick a shape and tap points on it: the magnifier shows what a tiny neighbourhood looks like. Find the points where the figure eight, the letter T and the two
              touching spheres fail to look like ordinary space, and check that the tip of the cone does not.
            </p>
          }
        />
        <IsItAManifold />
        <DeepDive title="Three-dimensional manifolds, and the shape of our universe" accentColor="rose">
          <p>
            <strong>The local test.</strong> A point of a shape is a manifold point of dimension n when a small sphere round it meets the shape in a copy of the
            (n − 1)-dimensional sphere: two points for a curve, a circle for a surface. At the crossing of a figure eight a small circle meets the curve in four points,
            and where two spheres touch a small sphere meets them in two circles, so neither is a manifold there. Corners and creases do not count: the tip of a cone can
            be flattened into a disc without tearing, so topologically it is an ordinary point, even though the cone is not smooth there as a surface in space.
          </p>
          <p>
            <strong>3-manifolds.</strong> A 3-manifold looks like ordinary three-dimensional space near each point. The space we live in looks like that, at least as far
            as anyone can tell, so a 3-manifold could be the shape of space itself. If the universe is finite and has no edge, it is a closed 3-manifold, and the
            question of which one is open: it could be the 3-sphere S³, the three-dimensional analogue of the sphere, or the 3-torus, a cube with opposite faces glued, or
            something stranger. The Poincaré conjecture is a statement about exactly these spaces. See{' '}
            <Link href="/poincare-conjecture/the-three-sphere" className={LINK}>
              The 3-Sphere
            </Link>{' '}
            and{' '}
            <Link href="/poincare-conjecture/building-three-manifolds" className={LINK}>
              Building 3-Manifolds
            </Link>
            .
          </p>
          <p>
            <strong>Looking for the shape of space.</strong> The walker’s view in the first demo is how cosmologists have searched for the shape of the universe. If space
            closed up on a scale smaller than the distance light has travelled since the early universe, we would see the same regions more than once in different
            directions, much as the walker sees copies of the room. One search looks for matching pairs of circles in the maps of the cosmic microwave background. No
            convincing repetition has been found, so if space does close up, it seems to do so on a scale comparable to the observable universe or larger. See also{' '}
            <ModuleLink href="/topology/applications" className={LINK}>
              Topology at Work
            </ModuleLink>{' '}
            in the Topology module.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="list-disc space-y-2 pl-5">
          <li>An n-manifold looks like ordinary n-dimensional space near every point, but may be joined up differently overall.</li>
          <li>From inside, the torus, Klein bottle and plane all look flat; only long walks reveal copies, return trips and mirror reversal.</li>
          <li>Charts are flat maps of patches; an atlas covers the space, and the sphere needs at least two charts.</li>
          <li>A point fails to be a manifold point when a tiny sphere round it meets the shape in the wrong thing, as at a crossing.</li>
        </ul>
      </SummaryCard>
    </PoincarePageLayout>
  );
}
