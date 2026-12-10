import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KnotTheoryPageLayout } from '@/components/KnotTheory/KnotTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { SeifertSteps } from '@/components/KnotTheory/SeifertSurfaces/SeifertSteps';
import { SurfaceIn3D } from '@/components/KnotTheory/SeifertSurfaces/SurfaceIn3D';
import { SeifertMatrix } from '@/components/KnotTheory/SeifertSurfaces/SeifertMatrix';
import { Knot } from '@/components/KnotTheory/shared/Knot';

export const metadata: Metadata = {
  title: 'Seifert Surfaces | Knot Theory | MathAtlas',
  description:
    'Every knot is the edge of a surface with two sides. Run Seifert’s algorithm step by step on any knot, turn the surface it builds in 3D, read off its genus, and compute the Seifert matrix from loops on the surface.',
};

const LINK = 'text-module hover:underline';

export default function SeifertSurfacesPage() {
  return (
    <KnotTheoryPageLayout slug="seifert-surfaces">
      <PageHeader title="Seifert Surfaces" theme="cyan">
        <p>
          Dip a wire loop in soapy water and it comes out holding a film. Every knot is the edge of some surface like that, and in 1935 Herbert Seifert gave a recipe
          that builds one with <strong>two sides</strong>, like a sheet of paper and unlike a Möbius band, from any diagram of the knot. The surface turns a knot
          into something you can measure: how many handles it needs, and how loops on it wind round each other. Those measurements give the knot&rsquo;s genus, its
          signature and its Alexander polynomial.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Seifert’s Algorithm, Step by Step"
          theme="cyan"
          description={
            <p>
              Four steps turn a diagram into a surface. Pick a knot and step through them: the circles, discs and bands are computed from the knot&rsquo;s PD code and
              drawn on its diagram.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <SeifertSteps />
        </ClientOnly>
        <DeepDive title="Why the genus is (c − s + 1)/2" accentColor="cyan">
          <p>
            Build the surface from its pieces. Each disc adds 1 to the Euler characteristic (vertices minus edges plus faces). Each band is a rectangle glued to
            the discs along two opposite ends: it brings one new face and its two free edges but no new vertices, so it adds 1 − 2 = −1. So the surface has Euler
            characteristic s − c. A closed surface of genus g has Euler characteristic 2 − 2g, and cutting one hole for the knot to be its edge takes away 1,
            so s − c = 1 − 2g and g = (c − s + 1)/2.
          </p>
          <p>
            The <strong>genus of a knot</strong> is the smallest genus of any two-sided surface it bounds. Seifert&rsquo;s algorithm gives an upper bound, and it
            can overshoot: a tangled diagram usually has extra circles and extra crossings that cost handles. For alternating diagrams with no removable crossing
            it never overshoots, a theorem proved independently by Kunio Murasugi (1958) and Richard Crowell (1959); the module&rsquo;s tests confirm it for every
            alternating knot up to 10 crossings. Non-alternating knots such as <Knot name="9_42" /> and <Knot name="10_133" /> are different: Seifert&rsquo;s
            algorithm on their table diagrams gives one more handle than they need.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Surface in 3D"
          theme="cyan"
          description={
            <p>
              The same surface built in space: each disc at a height set by how deeply its circle is nested, each band twisted half a turn so its edges are the two
              strands of a crossing. The knot is the cyan tube round its edge.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <SurfaceIn3D />
        </ClientOnly>
        <DeepDive title="Every knot bounds a surface" accentColor="cyan">
          <p>
            Seifert&rsquo;s construction proves that every knot is the boundary of an orientable surface, and the proof is the algorithm itself: the smoothing at a
            crossing always joins an incoming strand to an outgoing one, so the circles are oriented, and the half-twisted bands carry the orientation of one disc
            to the next. Colour the side of each disc from which its circle runs counterclockwise blue and the other side pink; every band joins blue to blue. That
            is exactly what the second colouring shows.
          </p>
          <p>
            The genus defined by these surfaces is additive: the genus of a connected sum is the sum of the genera, which is one way to prove that a knot cannot be
            cancelled by adding another. The unknot is the only knot of genus 0, since only it bounds a disc. Telling whether a knot bounds a surface of a given
            genus is decidable but hard, and how the surface sits in space can be complicated; Seifert surfaces of the same knot need not be isotopic.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Seifert Matrix"
          theme="cyan"
          description={
            <p>
              A surface of genus g has 2g independent loops. Push one loop off the surface and ask how it links another: the table of answers is the Seifert matrix V.
              Click an entry to see the two loops on the surface.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <SeifertMatrix />
        </ClientOnly>
        <DeepDive title="How the matrix is computed" accentColor="cyan">
          <p>
            The loops come from the Seifert graph, with a vertex for each circle and an edge for each band: every edge left out of a spanning tree closes up one
            loop, and there are c − s + 1 = 2g of them. Entry V<sub>ij</sub> is the linking number of loop i with loop j lifted slightly off the surface on its
            positive side. The program finds it by looking down on the surface and counting, with signs, the places where loop i passes over the lifted loop j: in
            the half twist of a band both loops cross, where a band to an inner circle folds back over the disc round it, and on discs whose positive side faces
            down.
          </p>
          <p>
            Different surfaces and different loops give different matrices, but the quantities computed from V do not change. det(V − tV<sup>T</sup>) is the{' '}
            <Link href="/knot-theory/the-alexander-polynomial" className={LINK}>
              Alexander polynomial
            </Link>
            , and the signature of the symmetric matrix V + V<sup>T</sup> (positive eigenvalues minus negative ones) is the knot&rsquo;s signature, which bounds the
            unknotting number in{' '}
            <Link href="/knot-theory/unknotting" className={LINK}>
              Unknotting
            </Link>{' '}
            and the four-dimensional genus in{' '}
            <Link href="/knot-theory/slice-knots-and-four-dimensions" className={LINK}>
              Slice Knots and Four Dimensions
            </Link>
            . The module&rsquo;s tests run this construction on all 2,977 knots up to 12 crossings in the KnotInfo table and recover both invariants for every one.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>Every knot is the edge of a two-sided surface, and Seifert&rsquo;s algorithm (1935) builds one from any diagram.</li>
          <li>Smoothing the crossings gives the Seifert circles; discs on the circles and a half-twisted band at each crossing make the surface.</li>
          <li>With c crossings and s circles the surface has genus (c − s + 1)/2, an upper bound for the genus of the knot, exact for reduced alternating diagrams.</li>
          <li>Linking numbers between loops on the surface form the Seifert matrix V.</li>
          <li>det(V − tV<sup>T</sup>) is the Alexander polynomial and the signature of V + V<sup>T</sup> is the knot signature, whatever surface you start from.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/knot-theory/the-alexander-polynomial" className={LINK}>
            The Alexander Polynomial
          </Link>{' '}
          for what the matrix computes,{' '}
          <Link href="/knot-theory/torus-knots-and-braids" className={LINK}>
            Torus Knots and Braids
          </Link>{' '}
          for the surfaces of closed braids, and <ModuleLink href="/topology">Topology</ModuleLink> for surfaces, orientability and the Euler characteristic.
        </p>
      </SummaryCard>
    </KnotTheoryPageLayout>
  );
}
