import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BeautifulVarietiesPageLayout } from '@/components/BeautifulVarieties/BeautifulVarietiesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SingularitySculptureGallery } from '@/components/BeautifulVarieties/ADESingularities/SingularitySculptureGallery';
import { ResolutionGraphExplorer } from '@/components/BeautifulVarieties/ADESingularities/ResolutionGraphExplorer';
import { ADECoincidence } from '@/components/BeautifulVarieties/ADESingularities/ADECoincidence';

export const metadata: Metadata = {
  title: 'The ADE Singularities | Beautiful Varieties | MathAtlas',
  description:
    'A sculptural gallery of the du Val singularities — and the Dynkin diagrams, Platonic solids, and finite groups hiding inside each one.',
};

export default function ADESingularitiesPage() {
  return (
    <BeautifulVarietiesPageLayout slug="ade-singularities">
      <PageHeader title="The ADE Singularities" theme="fuchsia">
        <p>
          The tame surface singularities come in exactly five families, named
          A<sub>n</sub>, D<sub>n</sub>, E<sub>6</sub>, E<sub>7</sub>, E<sub>8</sub> &mdash; the same
          list that classifies Lie algebras and the symmetries of the Platonic solids.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Sculpture Gallery"
          theme="fuchsia"
          description={
            <p>
              Walk through the nine sculptures, from the double cone A<sub>1</sub> to the three
              exceptional shapes. The pulsing beacon marks the singular point.
            </p>
          }
        />
        <SingularitySculptureGallery />
        <DeepDive title="What Makes These the &ldquo;Simple&rdquo; Singularities" accentColor="fuchsia">
          <p>
            A surface singularity is a point where the surface fails to be smooth — where it
            pinches, crosses itself, or comes to a cone. The du Val singularities are the ones
            that are as mild as a genuine singularity can be. Formally they are the{' '}
            <em>rational double points</em>: resolving them costs nothing in terms of the
            surface&rsquo;s global invariants, because the exceptional curves you insert are all
            spheres of self-intersection &minus;2.
          </p>
          <p>
            Every one of them arises the same way. Take the complex plane C<sup>2</sup> and a
            finite group &Gamma; of rotations acting on it — a finite subgroup of SU(2). The
            quotient C<sup>2</sup>/&Gamma; is a surface with exactly one singular point, sitting
            where the origin was, and every simple surface singularity is one of these quotients.
            The classification of the singularities <em>is</em> the classification of the finite
            subgroups of SU(2). This is the <strong>McKay correspondence</strong>.
          </p>
          <p>
            The sculptures above are honest but partial: they are the <em>real</em> slices of
            complex surfaces. Over C the sign choices in x&sup2; + y&sup2; + z<sup>n+1</sup> = 0
            do not matter, since you can absorb them by scaling coordinates. Over R they matter a
            great deal — the all-plus forms often have almost no real points at all — so each
            sculpture uses the sign variant with the richest real picture. What you are looking
            at is a shadow of the true object, chosen to be the most photogenic shadow available.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Resolving the Singularity"
          theme="fuchsia"
          description={
            <p>
              Blow up the singular point step by step and watch spheres appear until the surface is
              smooth. They form a Dynkin diagram; toggle the matrix to compare it with the Cartan
              matrix.
            </p>
          }
        />
        <ResolutionGraphExplorer />
        <DeepDive title="Blowing Up, and the Graph That Falls Out" accentColor="fuchsia">
          <p>
            A <strong>blow-up</strong> replaces a point by the set of all directions through it —
            a whole projective line, P<sup>1</sup>, which over the complex numbers is a sphere.
            It is a surgical tool: away from the point nothing changes, but the pinch at the
            centre is pulled apart and spread over the new sphere. Do it enough times and the
            surface becomes smooth. The union of the spheres you inserted is the{' '}
            <strong>exceptional divisor</strong>, and its <strong>dual graph</strong> — one node
            per sphere, one edge per intersection — is the resolution graph.
          </p>
          <p>
            For A<sub>n</sub> the graph is a chain of n spheres. For D<sub>n</sub> the chain
            sprouts a two-pronged fork at one end. For E<sub>6</sub>, E<sub>7</sub>,
            E<sub>8</sub> you get the three exceptional trees. No other graphs occur. That is the
            entire classification, and it is forced: the intersection form has to be negative
            definite, and the negative-definite simply-laced graphs are exactly the ADE diagrams.
          </p>
          <p>
            You can explore blow-ups in their own right in the Algebraic Geometry module&rsquo;s{' '}
            <Link
              href="/algebraic-geometry/singularities-blowups"
              className="text-violet-600 dark:text-violet-400 hover:underline"
            >
              Singularities &amp; Blow-ups
            </Link>{' '}
            lesson, and meet Dynkin diagrams on their home turf in{' '}
            <Link href="/lie-groups" className="text-purple-600 dark:text-purple-400 hover:underline">
              Lie Groups
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Coincidence That Isn't One"
          theme="fuchsia"
          description={
            <p>
              Click any row to light up a Platonic solid, a group of rotations, a Dynkin diagram,
              and a singular surface that turn out to be the same object.
            </p>
          }
        />
        <ADECoincidence />
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>The simple surface singularities are exactly A<sub>n</sub>, D<sub>n</sub>, E<sub>6</sub>, E<sub>7</sub>, E<sub>8</sub>.</li>
          <li>Resolving one inserts spheres that meet in the pattern of a Dynkin diagram.</li>
          <li>Their intersection numbers are the Cartan matrix with every sign flipped.</li>
          <li>E<sub>8</sub> comes from the icosahedron, via x&sup2; + y&sup3; + z&#8309; = 0.</li>
        </ul>
      </SummaryCard>
    </BeautifulVarietiesPageLayout>
  );
}
