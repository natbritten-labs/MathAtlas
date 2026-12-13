import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ProofTechniquesPageLayout } from '@/components/ProofTechniques/ProofTechniquesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { HandshakeGraph } from '@/components/ProofTechniques/CountingTwoWays/HandshakeGraph';
import { LatticePaths } from '@/components/ProofTechniques/CountingTwoWays/LatticePaths';
import { CatalanBijections } from '@/components/ProofTechniques/CountingTwoWays/CatalanBijections';

export const metadata: Metadata = {
  title: 'Counting Two Ways | Proof Techniques | MathAtlas',
  description:
    'Double counting and bijective proofs: the handshake lemma on a graph you draw, Pascal’s identity and the row sums of Pascal’s triangle as two counts of lattice paths, and Catalan objects matched one to one: brackets, Dyck paths, trees and triangulations.',
};

const LINK = 'text-module hover:underline';

export default function CountingTwoWaysPage() {
  return (
    <ProofTechniquesPageLayout slug="counting-two-ways">
      <PageHeader title="Counting Two Ways" theme="teal">
        <p>
          Two ideas from combinatorics prove identities without algebra. <strong>Double counting</strong>: count one set in two different ways, and the two answers must be
          equal. <strong>Bijective proof</strong>: show that two sets have the same size by pairing their elements off one to one. The first line of such a proof names the set
          being counted, or the map; the last line says the counts agree. The demos below compute both counts, or the map, on objects you build.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Handshake Lemma"
          theme="teal"
          description={
            <p>
              Click two vertices to join them with an edge, or to remove the edge between them. The number inside each vertex is its degree, the number of edges at it. Odd
              degrees are ringed in rose. Each edge’s two ends are the amber dots: the set counted two ways.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <HandshakeGraph />
        </ClientOnly>
        <TheoremProof name="handshake lemma" statement={<>In any finite graph, the sum of the degrees of the vertices is twice the number of edges. Consequently, the number of vertices of odd degree is even.</>}>
          <p>
            Let the graph have vertex set V and edge set E, and count the set of pairs (v, e) such that v is an end of the edge e. Counting by vertices, each v is in exactly
            deg(v) such pairs, giving the sum of the degrees. Counting by edges, each e has exactly two ends, giving 2|E|. These count the same set, so
          </p>
          <Formula>∑ deg(v) = 2|E|.</Formula>
          <p>
            For the second statement, split the sum into the vertices of even degree and those of odd degree. The total and the even part are both even, so the odd part is
            even. A sum of odd numbers is even only when there is an even number of them.
          </p>
        </TheoremProof>
        <DeepDive title="The name, Euler, and what double counting needs" accentColor="teal">
          <p>
            The name comes from a party: if everyone counts the hands they shook, the total is twice the number of handshakes, and the number of people who shook an odd number
            of hands is even. Leonhard Euler used the same count in his paper on the bridges of Königsberg (presented in 1736, published in 1741): adding up the bridges at each
            landmass counts every bridge twice. See <ModuleLink href="/graph-theory/foundations">Graph Theory: Graph Foundations</ModuleLink>.
          </p>
          <p>
            The pattern to copy is in the proof’s first line: a set of pairs, (vertex, edge-end), that can be grouped by either coordinate. Most double counting proofs count a
            set of pairs, or the entries of a table, once by rows and once by columns. The skill is in finding the set; the algebra is then a line.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Paths on a Grid"
          theme="teal"
          description={
            <p>
              A path takes n steps, each right (R) or up (U). The number at each grid point counts the paths from the bottom-left corner to it. Step through the paths to the yellow
              corner and watch which way each one arrives. In the second mode, choose a subset of {'{'}1, …, n{'}'} and the path goes up at exactly those steps.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <LatticePaths />
        </ClientOnly>
        <TheoremProof name="Pascal’s identity" statement={<>For 1 ≤ k ≤ n − 1, C(n, k) = C(n − 1, k) + C(n − 1, k − 1).</>}>
          <p>
            Count the paths of n steps with exactly k up-steps. Choosing which k of the n steps go up determines the path, so there are C(n, k) of them.
          </p>
          <p>
            Count them again by the last step. A path whose last step is R is a path of n − 1 steps with k ups, followed by R: there are C(n − 1, k). A path whose last step is
            U is a path of n − 1 steps with k − 1 ups, followed by U: there are C(n − 1, k − 1). Every path ends in exactly one of these ways, so the two counts add to C(n,
            k).
          </p>
        </TheoremProof>
        <DeepDive title="Two proofs of each identity, and the triangle before Pascal" accentColor="teal">
          <p>
            Pascal’s identity also follows from the formula C(n, k) = n!/(k!(n − k)!) by putting the right side over a common denominator. The algebra confirms the identity;
            the count explains it. The row sum C(n, 0) + C(n, 1) + ⋯ + C(n, n) = 2<sup>n</sup> is the same contrast: by algebra it is the binomial theorem at x = y = 1, and by
            counting it is the second mode of the demo, subsets of {'{'}1, …, n{'}'} counted once by size and once by a yes or no for each element. The map from subsets to
            paths, “go up at the steps in the subset”, is a bijection, so the two sets have the same size.
          </p>
          <p>
            Blaise Pascal’s Traité du triangle arithmétique was written in 1654 and published in 1665; it proves properties of the triangle by an early form of induction. The
            triangle itself is much older. In China it is called Yang Hui’s triangle, after his book of 1261, in which he attributes it to Jia Xian in the eleventh century, and
            it was known to mathematicians in Persia and India as well. See{' '}
            <ModuleLink href="/combinatorics/combinations">Combinatorics: Combinations &amp; Pascal’s Triangle</ModuleLink> and{' '}
            <ModuleLink href="/combinatorics/identities">Combinatorial Identities</ModuleLink>, and{' '}
            <Link href="/proof-techniques/mathematical-induction" className={LINK}>
              Mathematical Induction
            </Link>{' '}
            for the algebraic route.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Catalan Objects, Matched One to One"
          theme="teal"
          description={
            <p>
              Type a balanced bracket string, or step through every one of a given size. The page draws the same object as a Dyck path, a triangulated polygon and a binary tree,
              each built from the last by an explicit rule. Matching colours mark matching parts; click one to follow it across all four pictures.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <CatalanBijections />
        </ClientOnly>
        <TheoremProof
          statement={
            <>
              For every n ≥ 0, the balanced bracket strings with n pairs and the triangulations of a convex polygon with n + 2 vertices are equinumerous: there are C<sub>n</sub>{' '}
              of each, where C₀ = 1 and C<sub>n+1</sub> = C₀C<sub>n</sub> + C₁C<sub>n−1</sub> + ⋯ + C<sub>n</sub>C₀.
            </>
          }
        >
          <p>
            Every non-empty balanced string w can be written in exactly one way as w = (A)B with A and B balanced: the “)” after A is the one that matches the first “(”.
            If A has i pairs then B has n − i, so the number of strings with n + 1 pairs is the sum over i of (strings with i pairs) × (strings with n − i pairs).
          </p>
          <p>
            Take a convex polygon with n + 3 vertices, label them 0, 1, …, n + 2 in order, and call the side from 0 to n + 2 the base. In any triangulation the base lies in exactly one triangle, with third
            vertex k for some 1 ≤ k ≤ n + 1. That triangle cuts off a polygon on vertices 0, …, k, with k + 1 vertices, and another on k, …, n + 2, with n − k + 3 vertices,
            each triangulated independently (a polygon with two vertices counts as having one, empty, triangulation). Setting i = k − 1, the number of triangulations of an
            (n + 3)-gon is the same sum over i.
          </p>
          <p>
            Both families have one member of size 0 and obey the same recurrence, so by strong induction on n they have the same size for every n. Matching (A)B with the
            triangulation whose base triangle has the triangulation of A on its left and that of B on its right gives an explicit bijection, the one the demo draws.
          </p>
        </TheoremProof>
        <DeepDive title="Euler, Segner, Catalan, and two hundred more" accentColor="teal">
          <p>
            Leonhard Euler counted the triangulations of polygons in 1751 and sent the numbers 1, 2, 5, 14, 42, 132, … to Christian Goldbach with a conjectured formula, C
            <sub>n</sub> = (2n)!/(n!(n + 1)!). Johann Andreas Segner found the recurrence above in a paper of 1758. In 1838 Gabriel Lamé gave a complete proof linking the two, and
            Eugène Catalan studied the same numbers as counts of bracketings; the name Catalan numbers came later. Richard Stanley’s book Catalan Numbers (2015) lists 214
            families counted by them. The values are OEIS A000108, recomputed in this lesson’s tests.
          </p>
          <p>
            Bijective proofs carry more than the count. Under the matching above, the k-th opening bracket, its closing partner, the k-th node of the tree in preorder and the
            k-th triangle all correspond, which is what the colours in the demo show; a statement about one family becomes a statement about the others. The recursion is the
            one in{' '}
            <Link href="/proof-techniques/strong-induction" className={LINK}>
              Strong and Structural Induction
            </Link>
            , where the same trees and bracket strings are built by hand. See also{' '}
            <ModuleLink href="/combinatorics/catalan-numbers">Combinatorics: Catalan Numbers</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Double counting: find one set and count it two ways; the identity is the statement that the counts agree.</li>
          <li>The handshake lemma counts edge-ends by vertex and by edge: the degrees sum to twice the edges, so odd-degree vertices come in pairs.</li>
          <li>Pascal’s identity splits the paths to a point by their last step; the row sum 2ⁿ counts subsets by size and by yes/no choices.</li>
          <li>A bijective proof pairs two sets off one to one; balanced brackets, Dyck paths, binary trees and polygon triangulations are all counted by the Catalan numbers.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/proof-techniques/pigeonhole-principle" className={LINK}>
            The Pigeonhole Principle
          </Link>{' '}
          for another proof by counting, <ModuleLink href="/combinatorics">Combinatorics</ModuleLink> and <ModuleLink href="/graph-theory">Graph Theory</ModuleLink>.
        </p>
      </SummaryCard>
    </ProofTechniquesPageLayout>
  );
}
