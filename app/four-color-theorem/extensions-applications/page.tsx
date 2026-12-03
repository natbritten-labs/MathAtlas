'use client';

import { FourColorTheoremPageLayout } from '@/components/FourColorTheorem/FourColorTheoremPageLayout';
import { ChromaticPolynomialBuilder } from '@/components/FourColorTheorem/ExtensionsApplications/ChromaticPolynomialBuilder';
import { ListColoringExplorer } from '@/components/FourColorTheorem/ExtensionsApplications/ListColoringExplorer';
import { BeyondPlanarExplorer } from '@/components/FourColorTheorem/ExtensionsApplications/BeyondPlanarExplorer';
import { DeepDive } from '@/components/shared/DeepDive';

export default function ExtensionsApplicationsPage() {
  return (
    <FourColorTheoremPageLayout slug="extensions-applications">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Extensions &amp; Applications
        </h2>
        <p className="text-foreground/80">
          Count every coloring, give each vertex its own palette, or move the map onto a
          doughnut, and the four color story changes.
        </p>
      </section>

      {/* Demo 1: Chromatic Polynomials */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Chromatic Polynomials
        </h2>
        <p className="text-foreground/80 mb-4">
          Load a preset or use Add Vertices and Add Edges to build a small graph, and
          watch its chromatic polynomial update. Notice how each new edge cuts the number
          of colorings.
        </p>
        <ChromaticPolynomialBuilder />
        <DeepDive title="Chromatic Polynomials" accentColor="blue">
          <p>
            The four color theorem sits at the intersection of many mathematical
            threads. Chromatic polynomials count the exact number of colorings. List
            coloring asks what happens when each vertex has its own palette. And on
            surfaces beyond the plane, the story changes completely.
          </p>
          <p>
            The chromatic polynomial P(G, k) counts exactly how many proper k-colorings
            a graph G has. The deletion-contraction algorithm computes P(G, k)
            recursively: delete an edge or contract it, and combine the results.
          </p>
          <p>
            <strong>Key insight:</strong> The chromatic polynomial P(G, k) counts
            exactly how many proper k-colorings a graph has. The four color theorem says
            P(G, 4) &gt; 0 for every planar graph. Deletion-contraction lets us compute
            P(G, k) recursively.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: List Coloring */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          List Coloring
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a scenario, click a vertex, and give it a color from its own list. The
          easier lists can be solved; in the Hard case, carefully chosen 2-color lists
          make it impossible.
        </p>
        <ListColoringExplorer />
        <DeepDive title="List Coloring" accentColor="blue">
          <p>
            In list coloring, each vertex has its own list of allowed colors. Can you
            always find a proper coloring using only the colors in each vertex&apos;s
            list?
          </p>
          <p>
            <strong>Key insight:</strong> In list coloring, each vertex has its own list
            of allowed colors. Thomassen proved every planar graph is 5-list-colorable,
            but some planar graphs are NOT 4-list-colorable -- list coloring is strictly
            harder than ordinary coloring.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Beyond the Plane */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Beyond the Plane
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between the plane, torus, Klein bottle, and double torus, and compare
          each surface&apos;s chromatic number with the Heawood formula.
        </p>
        <BeyondPlanarExplorer />
        <DeepDive title="Beyond the Plane" accentColor="blue">
          <p>
            What happens when we color maps on surfaces other than the plane? On a torus
            (a doughnut), 7 colors are needed. The Heawood formula gives the chromatic
            number for every surface except the Klein bottle -- and for the plane, its
            value of 4 is correct but proving it required the four color theorem.
          </p>
          <p>
            <strong>Key insight:</strong> On a torus, 7 colors are needed and sufficient
            (Heawood conjecture, proved by Ringel and Youngs). The four color theorem is
            actually the hardest case -- the plane is the one surface where
            Heawood&apos;s argument cannot prove the bound, so a separate proof was
            needed.
          </p>
          <p>
            <strong>The four color theorem is uniquely difficult:</strong> the plane is
            the only surface where the Heawood formula&apos;s value could not be proved
            by Heawood&apos;s argument -- it took a century and a computer.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-blue-50 to-sky-50 dark:from-blue-900/20 dark:to-sky-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Chromatic polynomials:</strong> P(G, k) counts the proper
            k-colorings
          </li>
          <li>
            <strong>List coloring is harder:</strong> every planar graph is 5-choosable
            but not always 4-choosable
          </li>
          <li>
            <strong>On a torus, 7 colors are needed</strong> 
          </li>
          <li>
            <strong>The plane is the hard case:</strong> Heawood&apos;s argument could
            not settle it
          </li>
        </ul>
      </section>
    </FourColorTheoremPageLayout>
  );
}
