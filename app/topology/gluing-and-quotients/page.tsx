import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TopologyPageLayout } from '@/components/Topology/TopologyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { GlueByWord } from '@/components/Topology/GluingAndQuotients/GlueByWord';
import { GlueInSpace } from '@/components/Topology/GluingAndQuotients/GlueInSpace';
import { WalkOnGlued } from '@/components/Topology/GluingAndQuotients/WalkOnGlued';

export const metadata: Metadata = {
  title: 'Gluing and Quotients | Topology | MathAtlas',
  description:
    'Glue the edges of a polygon by a word and get a torus, a Möbius band, a Klein bottle or a projective plane: corners matched, Euler characteristic and orientability computed, the gluing done in 3D, and a walker who comes back mirror-imaged.',
};

const LINK = 'text-module hover:underline';

export default function GluingAndQuotientsPage() {
  return (
    <TopologyPageLayout slug="gluing-and-quotients">
      <PageHeader title="Gluing and Quotients" theme="purple">
        <p>
          The quickest way to build a new space is to take one you know and declare some of its points to be the same. Glue the left and right edges of a square and you get a
          tube; glue its ends as well and you get a torus. The result is called a <strong>quotient</strong>: its points are the groups of points that were glued together, and a
          set of them is open when the points it contains form an open set in the original square. Almost every surface in topology is built this way, from a polygon and a rule
          saying which edges to glue.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="A Polygon and a Word"
          theme="purple"
          description={
            <p>
              Read the edges anticlockwise and give each a letter: a when its arrow points along the reading direction, a⁻¹ when it points back. Edges with the same letter are glued
              arrow to arrow. The page works out which corners end up as one point and what surface comes out.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <GlueByWord />
        </ClientOnly>
        <DeepDive title="Quotient spaces, and how the corners are matched" accentColor="purple">
          <p>
            Formally, a gluing is an equivalence relation ~ on a space X. The quotient X/~ has one point for each equivalence class, and the map q sending each point to its class
            is continuous by design: a set U in X/~ is declared open exactly when q⁻¹(U) is open in X. This is the largest topology for which q is continuous, and it is what makes
            “glue these two edges” precise.
          </p>
          <p>
            Corners are matched by a union–find computation. Each edge has a tail and a head. When two edges share a letter, the tail of one is glued to the tail of the other, and
            likewise the heads. Following these identifications until nothing changes splits the corners into classes; each class is one point of the surface. In aba⁻¹b⁻¹ all four
            corners become a single point, which is why a torus drawn as a square has one vertex, two edges and one face: χ = 1 − 2 + 1 = 0.
          </p>
          <p>
            Orientability is read off the arrows. A pair of edges glued so that their arrows point opposite ways round the polygon is glued like an ordinary seam; a pair pointing the
            same way turns the surface over, and that alone makes the surface non-orientable. With several polygons the test becomes a two-colouring problem: can every face be given
            a direction of reading so that every glued pair is read in opposite directions? The page solves it by breadth-first search. The Euler characteristic V − E + F counts
            points, glued edges and faces; see{' '}
            <Link href="/topology/basics" className={LINK}>
              What Is Topology?
            </Link>{' '}
            for why it does not depend on how a surface is cut up.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Gluing in Space"
          theme="purple"
          description={
            <p>
              Watch the gluing happen. The front of the sheet is violet and the back amber. On the torus the two colours never meet; on the Möbius band, the Klein bottle and the
              projective plane they run into each other at a seam, because those surfaces have only one side.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <GlueInSpace />
        </ClientOnly>
        <DeepDive title="Why two of these must cross themselves" accentColor="purple">
          <p>
            A closed surface sitting in ordinary space without crossing itself separates space into an inside and an outside (this is the higher-dimensional cousin of{' '}
            <Link href="/topology/the-jordan-curve-theorem" className={LINK}>
              the Jordan curve theorem
            </Link>
            ). The side facing the outside and the side facing the inside give it two sides, so it is orientable. The Klein bottle and the projective plane are closed and
            non-orientable, so in three dimensions they can only be <em>immersed</em>: drawn so that every small piece is an honest surface but different pieces pass through each
            other. In four dimensions both fit without crossing. The Möbius band has a boundary, so it escapes the argument and sits in space with no trouble.
          </p>
          <p>
            The Klein bottle here is the figure-eight immersion: a tube whose cross-section is a figure eight, carried round a circle while turning half a revolution, so that the
            figure eight comes back upside down and the ends match as the word says. The projective plane is Boy’s surface. David Hilbert asked his student Werner Boy to prove that
            the projective plane cannot be immersed in space; in his 1901 dissertation Boy found an immersion instead. The formula used here, built from a rational function of a
            complex variable, is due to Robert Bryant and Rob Kusner.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="A Walk Across the Seams"
          theme="purple"
          description={
            <p>
              A walker heads off in a straight line. Each time it leaves through an edge it comes back through the partner edge, where the arrows match. It carries a yellow dot on its
              left. Click inside the polygon to move the start, and turn the direction until it crosses a twisted pair.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <WalkOnGlued />
        </ClientOnly>
        <DeepDive title="Orientation, and products and cones" accentColor="purple">
          <p>
            A surface is orientable when a sense of “clockwise” can be chosen consistently everywhere. The walker makes this concrete. On a non-orientable surface there is a loop,
            the <em>orientation-reversing loop</em>, along which a small clock comes back running anticlockwise. On the Klein bottle abab⁻¹ that loop is any path crossing a once;
            on the Möbius band it is the core circle. On the torus no loop reverses anything: a walker crossing a and b any number of times always keeps its dot on the left.
          </p>
          <p>
            Gluing is one of a handful of ways to build spaces. The <strong>product</strong> X × Y takes pairs of points: the circle times the circle is the torus, and the circle
            times an interval is the annulus. The <strong>cone</strong> on X is X × [0, 1] with the top X × {'{1}'} squashed to a single point: the cone on a circle is a disc,
            and the cone on anything is contractible (see{' '}
            <Link href="/topology/homotopy" className={LINK}>
              Homotopy
            </Link>
            ). Squashing a whole subspace to a point is another quotient: a disc with its boundary circle squashed to a point is the sphere.
          </p>
          <p>
            <strong>History.</strong> August Möbius and Johann Benedict Listing found the one-sided band independently in 1858; Listing published first, in 1861. Bernhard Riemann’s
            work on functions of a complex variable (1851 and 1857) introduced surfaces cut along curves and glued along their edges, and with them the idea of studying a surface by
            cutting it open. Felix Klein described the bottle that bears his name in 1882.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A quotient space glues points together; a set in it is open when the points glued into it form an open set before gluing.</li>
          <li>A polygon with a word on its edges is a recipe for a surface: aba⁻¹b⁻¹ is the torus, abab⁻¹ the Klein bottle, abab and aa the projective plane, abcb the Möbius band.</li>
          <li>Glued corners are found by following the arrows; V − E + F then gives the Euler characteristic.</li>
          <li>A letter whose two edges point the same way round the polygon is a twist, and one twist makes the surface non-orientable.</li>
          <li>Closed non-orientable surfaces cannot sit in three-dimensional space without crossing themselves.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/topology/surfaces" className={LINK}>
            The Classification of Surfaces
          </Link>{' '}
          for why these words cover every closed surface,{' '}
          <Link href="/topology/fundamental-group" className={LINK}>
            The Fundamental Group
          </Link>{' '}
          for loops on the glued square, <ModuleLink href="/algebraic-topology/building-spaces">Algebraic Topology</ModuleLink> for building spaces from cells, and{' '}
          <ModuleLink href="/differential-geometry">Differential Geometry</ModuleLink> for the curvature of these surfaces.
        </p>
      </SummaryCard>
    </TopologyPageLayout>
  );
}
