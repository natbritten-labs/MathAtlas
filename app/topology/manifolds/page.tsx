import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TopologyPageLayout } from '@/components/Topology/TopologyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { ChartsOnCircle } from '@/components/Topology/Manifolds/ChartsOnCircle';
import { LocalTest } from '@/components/Topology/Manifolds/LocalTest';
import { RobotArmTorus } from '@/components/Topology/Manifolds/RobotArmTorus';

export const metadata: Metadata = {
  title: 'Manifolds | Topology | MathAtlas',
  description:
    'Spaces that look like flat space up close: charts and transition maps on the circle, a local test that finds the points where a drawn shape fails to be a manifold, and the torus of poses of a two-joint robot arm with obstacles cut out live.',
};

const LINK = 'text-module hover:underline';

export default function ManifoldsPage() {
  return (
    <TopologyPageLayout slug="manifolds">
      <PageHeader title="Manifolds" theme="purple">
        <p>
          The surface of the Earth looks flat to someone standing on it, though it is a sphere. A <strong>manifold</strong> is a space with that property: every point has a
          neighbourhood that looks like ordinary n-dimensional space. Curves are 1-manifolds, surfaces are 2-manifolds, and the universe we live in is, as far as anyone can tell, a
          3-manifold. The local picture is always the same; everything interesting is in how the pieces fit together.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Charts and Transition Maps"
          theme="purple"
          description={
            <p>
              A chart flattens part of a manifold onto a line or a plane, like a page of an atlas. The circle needs at least two. Move the point and read its coordinate in each
              chart; where two charts overlap, the transition map converts one into the other.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <ChartsOnCircle />
        </ClientOnly>
        <DeepDive title="The definition, and why it insists on two extra conditions" accentColor="purple">
          <p>
            An n-dimensional topological manifold is a space M in which every point has an open neighbourhood homeomorphic to an open subset of ℝⁿ (a chart), and which is also{' '}
            <strong>Hausdorff</strong> (two different points have disjoint neighbourhoods) and <strong>second countable</strong> (some countable collection of open sets generates
            the topology). A collection of charts covering M is an atlas. If every transition map is smooth, the atlas makes M a smooth manifold, and calculus can be done on it.
          </p>
          <p>
            The extra conditions rule out spaces that are locally fine but globally strange. The <em>line with two origins</em> takes two copies of the real line and glues them
            everywhere except at 0. Every point has a neighbourhood like an interval, but the two origins cannot be separated by open sets: a sequence approaching 0 converges to
            both. The <em>long line</em> glues together uncountably many intervals, one for each countable ordinal. It is locally an interval, Hausdorff and path-connected, but it
            is too long to be second countable and cannot be embedded in any ℝⁿ; see{' '}
            <Link href="/topology/strange-spaces" className={LINK}>
              Strange Spaces
            </Link>
            .
          </p>
          <p>
            With both conditions, every manifold fits inside some Euclidean space. Hassler Whitney proved in 1936 that a smooth n-manifold embeds in ℝ²ⁿ⁺¹, and in 1944 that ℝ²ⁿ
            is enough. The bound is sharp in general: the Klein bottle and the projective plane, both 2-manifolds, do not embed in ℝ³ but do embed in ℝ⁴.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Is This a Manifold?"
          theme="purple"
          description={
            <p>
              Near a point of a curve, a small circle round the point meets the curve exactly twice. Pick a shape, or draw one, and the page tests every end and every crossing.
              Click on the shape to test any point with a circle you can resize.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <LocalTest />
        </ClientOnly>
        <DeepDive title="Why the count of arms is a topological invariant" accentColor="purple">
          <p>
            If a point p has a neighbourhood homeomorphic to an open interval, then removing p from a small connected neighbourhood leaves exactly two pieces. At the centre of a
            cross, every small connected neighbourhood falls into four pieces when the centre is removed, and a homeomorphism would have to preserve that count. So the centre of
            a cross is not a manifold point, however smooth the arms are. The corner of a V, on the other hand, has two arms like any other point: manifolds do not see corners.
            Smoothness is extra structure, added with charts whose transition maps are smooth.
          </p>
          <p>
            The same idea works one dimension up with a small sphere in place of a small circle. At a point of a surface the sphere meets it in a single closed curve. At the tip
            of a double cone it meets it in two separate circles, so the double cone is not a surface. A single cone passes: its tip has one circle around it, and the cone is
            homeomorphic to a disc.
          </p>
          <p>
            Connected 1-manifolds are easy to list: the circle, the open interval, and the half-open and closed intervals with their ends as boundary. The surfaces are listed in{' '}
            <Link href="/topology/surfaces" className={LINK}>
              The Classification of Surfaces
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Torus of Poses"
          theme="purple"
          description={
            <p>
              A robot arm with a shoulder and an elbow is set by two angles. All its poses form a space, its configuration space, and since each angle goes round a circle that
              space is a torus. Drag the arm, or click on the square. Posts in the way cut pieces out of the torus.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <RobotArmTorus />
        </ClientOnly>
        <DeepDive title="Configuration spaces, and dimensions three and four" accentColor="purple">
          <p>
            The configuration space of a mechanical system has one point for each position of the system. Two hinges give the torus S¹ × S¹; a rigid body moving in space has a
            six-dimensional configuration space, three dimensions for where it is and three for which way it faces. Planning a motion means finding a path in that space, and the
            free part of it, with the collisions removed, decides what is possible. See{' '}
            <Link href="/topology/applications" className={LINK}>
              Topology at Work
            </Link>{' '}
            for motion planning in practice.
          </p>
          <p>
            Even two points moving on a circle make a manifold worth knowing. If they are labelled and must stay apart, the pairs (θ, φ) with θ ≠ φ are the torus with its diagonal
            removed, an open annulus. If they are unlabelled, swapping them changes nothing, and the configuration space becomes an open Möbius band.
          </p>
          <p>
            Bernhard Riemann introduced manifolds of any dimension (“mehrfach ausgedehnte Grössen”) in his 1854 lecture on the foundations of geometry. Henri Poincaré’s{' '}
            <em>Analysis Situs</em> of 1895 studied them with the tools of topology, and Hermann Weyl’s book on Riemann surfaces (1913) gave the definition by charts used today. In
            dimension three Poincaré asked whether a simply connected closed manifold must be the sphere; Grigori Perelman proved it in 2002–2003, as told in the{' '}
            <ModuleLink href="/poincare-conjecture/manifolds">Poincaré Conjecture</ModuleLink> module. Dimension four is stranger still: ℝ⁴ is the only ℝⁿ with more than one smooth
            structure, a result of Simon Donaldson and Michael Freedman’s work in the early 1980s.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A manifold looks like ℝⁿ near every point; charts record that, and transition maps convert between overlapping charts.</li>
          <li>One chart cannot cover the circle; two stereographic charts can, with transition map t ↦ 1/t.</li>
          <li>Counting the arms through a small circle finds the points where a shape is not a 1-manifold: one arm is an end, three or more a junction. Corners are fine.</li>
          <li>The poses of a two-joint arm form a torus, and obstacles carve the free poses into pieces; a motion exists exactly when two poses lie in the same piece.</li>
          <li>The Hausdorff and second-countable conditions rule out the line with two origins and the long line.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/topology/gluing-and-quotients" className={LINK}>
            Gluing and Quotients
          </Link>{' '}
          for the torus as a glued square,{' '}
          <ModuleLink href="/poincare-conjecture/the-three-sphere">Poincaré Conjecture</ModuleLink> for three-dimensional manifolds,{' '}
          <ModuleLink href="/differential-geometry">Differential Geometry</ModuleLink> for smooth manifolds and curvature, and{' '}
          <ModuleLink href="/hopf-fibration">Hopf Fibration</ModuleLink> for the three-sphere filled with circles.
        </p>
      </SummaryCard>
    </TopologyPageLayout>
  );
}
