import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TopologyPageLayout } from '@/components/Topology/TopologyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { ClassifyWords } from '@/components/Topology/Surfaces/ClassifyWords';
import { NormalFormSteps } from '@/components/Topology/Surfaces/NormalFormSteps';
import { TriangulationLab } from '@/components/Topology/Surfaces/TriangulationLab';

export const metadata: Metadata = {
  title: 'The Classification of Surfaces | Topology | MathAtlas',
  description:
    'Every closed surface is a sphere with handles or crosscaps. Read the Euler characteristic, orientability and boundary from any polygon word, run the cut-and-paste normal form step by step, and edit a triangulation to see why χ never changes.',
};

const LINK = 'text-module hover:underline';

export default function SurfacesPage() {
  return (
    <TopologyPageLayout slug="surfaces">
      <PageHeader title="The Classification of Surfaces" theme="purple">
        <p>
          A surface is a space that looks like a piece of the plane near every point. The sphere, the torus and the Klein bottle are examples, and so is anything glued from
          polygons as in{' '}
          <Link href="/topology/gluing-and-quotients" className={LINK}>
            Gluing and Quotients
          </Link>
          . There seem to be endless possibilities, but for closed surfaces (compact, connected, with no boundary) there is a complete list. Every one is a sphere with some number
          of handles added, or a sphere with some number of crosscaps added. Two numbers decide which: the <strong>Euler characteristic</strong> χ and whether the surface is{' '}
          <strong>orientable</strong>.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Name Any Surface"
          theme="purple"
          description={
            <p>
              Type faces as words, separated by commas. The page glues them, counts points, edges and faces, checks for a twist, and finds the surface in the list. Corners that
              become one point share a colour across all the faces.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <ClassifyWords />
        </ClientOnly>
        <DeepDive title="The theorem, and surfaces with boundary" accentColor="purple">
          <p>
            <strong>Classification theorem.</strong> Every closed surface is homeomorphic to exactly one of: the sphere S²; the connected sum of g ≥ 1 tori, with χ = 2 − 2g; or
            the connected sum of k ≥ 1 projective planes, with χ = 2 − k. So the sphere, torus, double torus, … are told apart by χ, and so are the projective plane, Klein bottle
            (k = 2), and so on. A surface is in the first list exactly when it is orientable.
          </p>
          <p>
            A compact surface with boundary has a finite number b of boundary circles. Gluing a disc onto each gives a closed surface with χ larger by b, so compact surfaces are
            classified by χ, orientability and b together. The disc is the sphere with one hole, the annulus the sphere with two, and the Möbius band the projective plane with one.
          </p>
          <p>
            None of this needs the surface to be curved or measured. The theorem is purely topological, which is why{' '}
            <ModuleLink href="/differential-geometry">Differential Geometry</ModuleLink> can then ask the further question of which shapes and curvatures each surface admits.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Cut and Paste to Normal Form"
          theme="purple"
          description={
            <p>
              The proof is an algorithm. Cut the polygon along a diagonal, glue the two pieces back along another pair of edges, and the surface stays the same while its word
              changes. A few rules applied in order bring any word to aa⁻¹, to a run of handles a₁b₁a₁⁻¹b₁⁻¹⋯, or to a run of crosscaps a₁a₁a₂a₂⋯.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <NormalFormSteps />
        </ClientOnly>
        <DeepDive title="Why each step works" accentColor="purple">
          <p>
            <strong>Folds.</strong> A pair xx⁻¹ side by side closes like a zip and can be removed, unless it is the whole word, which is the sphere.
          </p>
          <p>
            <strong>One point.</strong> If corners fall into several points, take an edge a from a point P to a different point Q, followed by an edge b leaving Q. Cut off the
            triangle formed by a, b and the diagonal, and glue it back along the other copy of b. One corner at Q disappears and one at P appears. Repeat until Q has a single
            corner; that corner then sits between x and x⁻¹, a fold, and cancelling it removes Q. The Euler characteristic is unchanged throughout, and since the edge count and
            face count stay fixed, so does the number of points once it reaches one.
          </p>
          <p>
            <strong>Crosscaps.</strong> A word a S a T, with a pointing the same way twice, becomes a a T S⁻¹ by cutting from the head of one a to the head of the other and gluing
            along a. Crosscaps already made lie wholly in S or in T and survive.
          </p>
          <p>
            <strong>Handles.</strong> With one point and every twist collected, each remaining pair x … x⁻¹ must be interlocked with some y: going round you meet x, y, x⁻¹, y⁻¹.
            Otherwise the letters between x and x⁻¹ would only be glued to each other, and the corners at either end of that stretch would be different points. Two cuts make
            xyx⁻¹y⁻¹ consecutive.
          </p>
          <p>
            <strong>Handle beside a crosscap.</strong> In the presence of a crosscap, a handle can be traded for two more crosscaps: the torus plus a projective plane is three
            projective planes. This is often called Dyck’s theorem, after Walther von Dyck’s work of 1888. It is why no surface needs both handles and crosscaps.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Triangulations and Connected Sums"
          theme="purple"
          description={
            <p>
              The Euler characteristic can be counted on any triangulation of a surface. Change the triangulation and V, E and F all move, but V − E + F does not. Then add a
              handle or a crosscap and watch χ drop.
            </p>
          }
        />
        <ClientOnly minHeight={680}>
          <TriangulationLab />
        </ClientOnly>
        <DeepDive title="Why χ is an invariant, and the history of the proof" accentColor="purple">
          <p>
            Each local move changes the counts in a balanced way. Subdividing a triangle adds 1 point, 3 edges and 2 triangles; splitting an edge does the same; flipping an edge
            changes nothing. Any two triangulations of the same surface have a common subdivision (for surfaces this was settled in the 1920s, alongside Radó’s theorem below),
            and subdividing never changes χ, so χ depends only on the surface. For polyhedra the same count is Euler’s V − E + F = 2; see{' '}
            <Link href="/topology/basics" className={LINK}>
              What Is Topology?
            </Link>
            .
          </p>
          <p>
            The connected sum S # T removes a small disc from each and glues the two boundary circles. With triangulations: drop one triangle from each and glue the holes. The
            three points and three edges of the holes are counted twice and the two removed triangles are lost, so χ(S # T) = χ(S) + χ(T) − 2. Adding a handle lowers χ by 2,
            adding a crosscap by 1.
          </p>
          <p>
            <strong>History.</strong> August Möbius (1863) and Camille Jordan (1866) classified closed orientable surfaces, Möbius by cutting them into elementary pieces and Jordan by
            counting the curves along which a surface can be cut without falling apart. Max Dehn and Poul Heegaard set out the classification of all closed surfaces, with polygon
            words, in their article on analysis situs in the <em>Encyklopädie der mathematischen Wissenschaften</em> (1907). Henry Brahana gave the first rigorous proof in the{' '}
            <em>Annals of Mathematics</em> (1921), assuming every surface can be triangulated; Tibor Radó proved that in 1925. A shorter argument, John Conway’s ZIP proof (zero
            irrelevancy proof), was written up by George Francis and Jeffrey Weeks in the <em>American Mathematical Monthly</em> in 1999.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Every closed surface is a sphere, a connected sum of g tori (χ = 2 − 2g) or a connected sum of k projective planes (χ = 2 − k).</li>
          <li>The Euler characteristic and orientability decide which; for surfaces with boundary, add the number of boundary circles.</li>
          <li>The cut-and-paste proof turns any polygon word into a normal form, one cut and one gluing at a time.</li>
          <li>V − E + F is the same for every triangulation of a surface, and χ(S # T) = χ(S) + χ(T) − 2.</li>
          <li>With a crosscap present, a handle is worth two crosscaps, so no surface needs both.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/topology/manifolds" className={LINK}>
            Manifolds
          </Link>{' '}
          for the higher-dimensional version of the question,{' '}
          <ModuleLink href="/poincare-conjecture/surfaces-classified">Poincaré Conjecture</ModuleLink> for how the surface story leads to three dimensions,{' '}
          <ModuleLink href="/algebraic-topology/homology">Algebraic Topology</ModuleLink> for χ as an alternating sum of Betti numbers, and{' '}
          <ModuleLink href="/differential-geometry">Differential Geometry</ModuleLink> for Gauss–Bonnet, which ties χ to curvature.
        </p>
      </SummaryCard>
    </TopologyPageLayout>
  );
}
