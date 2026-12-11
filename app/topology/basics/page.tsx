import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TopologyPageLayout } from '@/components/Topology/TopologyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { LetterSort } from '@/components/Topology/Basics/LetterSort';
import { MugToDoughnut } from '@/components/Topology/Basics/MugToDoughnut';
import { EulerBuilder } from '@/components/Topology/Basics/EulerBuilder';

export const metadata: Metadata = {
  title: 'What Is Topology? | Topology | MathAtlas',
  description:
    'Shapes up to continuous deformation: the alphabet sorted by homeomorphism from graph models of the letters, a coffee mug deformed into a doughnut through surfaces that are all tori, and Euler’s V − E + F on polyhedra you cut and drill.',
};

const LINK = 'text-module hover:underline';

export default function BasicsPage() {
  return (
    <TopologyPageLayout slug="basics">
      <PageHeader title="What Is Topology?" theme="purple">
        <p>
          Topology studies the properties of a shape that survive any amount of stretching and bending, as long as nothing is torn and nothing is glued. Lengths, angles
          and curvature do not survive, so a topologist treats a square and a circle as the same thing. What does survive is coarser and sturdier: how many pieces a shape
          has, how many holes, whether a loop can be pulled tight. Two shapes are the same to a topologist when there is a <strong>homeomorphism</strong> between them, a
          continuous map with a continuous inverse, which pairs their points off so that nearby points stay nearby in both directions.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Sorting the Alphabet"
          theme="purple"
          description={
            <p>
              Think of each capital letter as made of wire with no thickness. Which letters can be bent into which? Here each letter is a graph, and the page smooths away
              every corner and curve, then compares what is left. Switch to sorting by holes for a coarser notion of sameness.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <LetterSort />
        </ClientOnly>
        <DeepDive title="Why the skeleton decides, and why the font matters" accentColor="purple">
          <p>
            A homeomorphism has to send an end of a wire to an end, and a point where three strands meet to a point where three strands meet: remove a small neighbourhood
            of the point and count the pieces of what is left near it, and that count is preserved. Points inside a strand have exactly two directions to go, and there
            are infinitely many of them, so they carry no information. That is why the page deletes the vertices of degree 2, merging their two edges into one, and keeps
            only ends and junctions. Two graphs are homeomorphic exactly when what remains is the same graph, with the same number of edges between each pair of
            junctions and the same loops. The page checks this by trying every way of matching up the remaining vertices, at most six of them for a letter.
          </p>
          <p>
            The answer depends on how the letters are drawn. In this style Q’s tail just touches its ring, which makes Q a circle with a whisker, like P; when the tail
            crosses the ring, as it does in many typefaces, four strands meet at the crossing and Q is alone. Likewise K is homeomorphic to X when its arms meet the stem
            at one point, and to E, F, T and Y when the lower arm branches off the upper. Serifs add ends and junctions, so in a serif font almost every letter is in a class
            of its own.
          </p>
          <p>
            Sorting by holes is sorting up to <strong>homotopy equivalence</strong>, a looser relation in which a shape may also be shrunk: a whisker can be pulled back
            into its junction, and an arc can be shrunk to a point. A connected graph with V vertices and E edges is homotopy equivalent to E − V + 1 circles joined at a
            point, and that number is all that survives. See{' '}
            <Link href="/topology/homotopy" className={LINK}>
              Homotopy
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Mug and the Doughnut"
          theme="purple"
          description={
            <p>
              The standard joke is that a topologist cannot tell a coffee mug from a doughnut. Here is the deformation itself. Scrub the slider: the cavity of the cup fills
              in, then the body drains into the handle. Every frame is a surface computed from the slider’s value, and every one of them is a torus.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <MugToDoughnut />
        </ClientOnly>
        <DeepDive title="How every frame is guaranteed to be a torus" accentColor="purple">
          <p>
            The surface is described in coordinates (u, v) on a torus. The handle’s hole runs along an axis; u picks a half-plane through that axis, and in that half-plane
            a closed curve surrounds the point where the sky-blue core circle crosses it. The curve is given by its distance ρ(u, v) from that point in direction v. Any
            positive, continuous ρ that keeps the curve off the axis gives an embedded torus, because different half-planes only meet on the axis and each curve is
            star-shaped about its centre, so no two points of the surface ever coincide. The mug is chosen so its body meets every half-plane in a convex region containing
            the core point; then the body and the handle together are star-shaped half-plane by half-plane, which is what makes them a single ρ.
          </p>
          <p>
            The cavity is made afterwards by a map of all of space that slides each point down its own vertical line, by an amount that is greatest at the rim and zero at
            the base. As long as the slide is never steep enough to make one point overtake another on the same line, the map is a bijection of space, so it carries the
            torus to another embedded torus. The page uses a slope of at most 0.78, and the tests check it.
          </p>
          <p>
            The joke that a topologist is someone who cannot tell a coffee cup from a doughnut is folklore; where it first appeared in print is unclear. The mug here is
            solid clay, as in the joke, and so is the doughnut; the demo deforms their surfaces, and the same deformation extended inwards carries one solid onto the
            other.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Invariants Prove Difference"
          theme="purple"
          description={
            <p>
              A deformation shows two shapes are the same. To show they are different you need an <strong>invariant</strong>, a number no deformation can change. The first
              one found was Euler’s: count the vertices, edges and faces of a polyhedron and form V − E + F. Cut corners, raise pyramids, then drill a tunnel.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <EulerBuilder />
        </ClientOnly>
        <DeepDive title="Euler’s formula, Descartes, and the Euler characteristic" accentColor="purple">
          <p>
            Every convex polyhedron has V − E + F = 2. Leonhard Euler stated this in a letter to Christian Goldbach in 1750 and published it, with an attempted proof, in two
            papers written in 1750–1752 and printed in 1758 in the St Petersburg Academy’s <em>Novi Commentarii</em>. René Descartes had found an equivalent relation
            around 1630, in a manuscript on the angles of solids that was lost; Gottfried Leibniz copied it in 1676, and the copy was only rediscovered and published in
            1860. Euler’s proof was incomplete, and fixing it took a century: Cauchy’s 1813 proof, and the slow realisation that the formula fails for solids with tunnels,
            which is what the drill button shows. A polyhedron with g tunnels has V − E + F = 2 − 2g.
          </p>
          <p>
            Each move in the demo changes V, E and F so that the alternating sum is unchanged, and that is the reason it is an invariant: any two ways of cutting the same
            surface into polygons can be connected by such moves (subdividing an edge, cutting a face in two, and their reverses). So V − E + F belongs to the surface,
            not to the polyhedron. It is the surface’s <strong>Euler characteristic</strong> χ, and it proves that a sphere and a torus are not homeomorphic: one has χ = 2,
            the other χ = 0. See{' '}
            <Link href="/topology/surfaces" className={LINK}>
              The Classification of Surfaces
            </Link>{' '}
            for how far χ goes, and{' '}
            <Link href="/topology/gluing-and-quotients" className={LINK}>
              Gluing and Quotients
            </Link>{' '}
            for the torus made from a single square.
          </p>
          <p>
            The subject itself started with Euler too. His 1736 paper on the seven bridges of Königsberg, presented to the St Petersburg Academy in 1735, solved a problem
            where only the pattern of connections mattered, not distances; Euler called it a question of the “geometry of position”, after Leibniz. Johann Benedict Listing,
            a student of Gauss, coined the German word <em>Topologie</em> in a letter of 1836 and used it in print in his <em>Vorstudien zur Topologie</em> of 1847. Bernhard
            Riemann’s work on surfaces in the 1850s and Enrico Betti’s higher-dimensional counts of holes in 1871 followed, and Henri Poincaré’s long paper{' '}
            <em>Analysis Situs</em>, published in 1895 with five supplements to 1904, founded algebraic topology. The axioms for a topological space came later, from Felix
            Hausdorff in 1914; see{' '}
            <Link href="/topology/open-sets" className={LINK}>
              Open Sets and Topological Spaces
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Topology keeps only what survives continuous deformation without tearing or gluing. Two shapes are the same when a homeomorphism joins them.</li>
          <li>Letters drawn as wires are sorted by their skeletons of ends and junctions; up to homotopy only the number of holes is left.</li>
          <li>A mug and a doughnut are homeomorphic: a cavity is a dent, not a hole, and the handle’s hole survives every step.</li>
          <li>To prove two shapes differ, find an invariant. V − E + F is 2 for every polyhedron without tunnels and 2 − 2g with g tunnels.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/graph-theory/paths-cycles">Paths and Cycles</ModuleLink> for the bridges of Königsberg,{' '}
          <Link href="/topology/continuity" className={LINK}>
            Continuity
          </Link>{' '}
          for what a homeomorphism is precisely, and <ModuleLink href="/knot-theory">Knot Theory</ModuleLink> for loops in space that no deformation can untie.
        </p>
      </SummaryCard>
    </TopologyPageLayout>
  );
}
