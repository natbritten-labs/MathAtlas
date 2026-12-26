import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ConvexityAndPolytopesPageLayout } from '@/components/ConvexityAndPolytopes/ConvexityAndPolytopesPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { CyclicDemo } from '@/components/ConvexityAndPolytopes/HowMany/CyclicDemo';
import { FaceBudgetDemo } from '@/components/ConvexityAndPolytopes/HowMany/FaceBudgetDemo';
import { FarCornersDemo } from '@/components/ConvexityAndPolytopes/HowMany/FarCornersDemo';

export const metadata: Metadata = {
  title: 'How Many Faces? | Convexity and Polytopes | MathAtlas',
  description:
    'Polytopes in which every two corners are joined, the fewest and the most faces for a number of corners, and the farthest two corners can be apart.',
};

export default function HowManyFacesPage() {
  return (
    <ConvexityAndPolytopesPageLayout slug="how-many-faces">
      <PageHeader title="How Many Faces?" theme="rose">
        <p>In space, a solid with a hundred corners cannot have more than 196 faces. In four dimensions it can have 4,850 walls, and every two of its corners are joined by an edge. What is allowed up there, and what is not? Some of these questions were settled long ago. One got its answer only in November 2026, and no referee has confirmed it yet.</p>
      </PageHeader>

      <DemoSection title="Everybody Knows Everybody" try="Choose four beads and see whether they span a wall. Then switch to three dimensions and count the edges again." demo={<CyclicDemo />} minHeight={1250}>
        <Prose>
          Among solids without dents, only the tetrahedron has an edge between every two corners. In four dimensions you can have as many corners as you like, all joined. Put points on the curve (cos <em>t</em>, sin <em>t</em>, cos 2<em>t</em>, sin 2<em>t</em>) and take the hull. This is a <em>cyclic polytope</em>. Constantin Carathéodory knew it in 1907.
        </Prose>
        <TheoremProof kind="Theorem" accent="rose" statement="Take any n ≥ 5 points on the curve (cos t, sin t, cos 2t, sin 2t). In their hull every two of them are joined by an edge.">
          <p>Take two of the points, at <em>a</em> and <em>b</em>, and look at the function <em>f</em>(<em>t</em>) = (1 − cos(<em>t</em> − <em>a</em>))(1 − cos(<em>t</em> − <em>b</em>)). It is never negative, and it is zero only at <em>a</em> and <em>b</em>.</p>
          <p>Multiply out. Each factor is a mixture of 1, cos <em>t</em> and sin <em>t</em>, so the product is a mixture of 1, cos <em>t</em>, sin <em>t</em>, cos 2<em>t</em> and sin 2<em>t</em>. That is a constant plus a linear function of the four coordinates. So <em>f</em> = 0 describes a flat wall in four dimensions. It touches the curve at the two points and has the rest of the curve on one side. So the two points alone span a face of the hull, and that face is an edge.</p>
        </TheoremProof>
        <DeepDive title="David Gale’s rule for the walls" accentColor="rose">
          <p>A flat wall meets this curve in at most four points, because a mixture of the five functions has at most four zeros in one turn. So a wall through four of the corners crosses the curve at each of the four and nowhere else.</p>
          <p>At each crossing the curve changes sides. All other corners are on one side exactly when, between any two of them, the curve crosses an even number of times. That is the rule with the beads.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="The Fewest and the Most" try="Throw random points in five dimensions. Then choose the curve, and then the stack." demo={<FaceBudgetDemo />} minHeight={1200}>
        <Prose>
          Fix the number of corners, and let every wall be a simplex. How many edges, triangles and walls can there be? In 1970 Peter McMullen proved that the cyclic polytopes have the most of every kind. In 1973 David Barnette proved that the fewest belong to a simplex with low pyramids put on its walls, one after another.
        </Prose>
        <Prose>
          The proofs use a clever change of numbers. From the counts of faces one makes a new row, the <em>h</em>-numbers. The row reads the same forwards and backwards, whatever the polytope, a fact due to Max Dehn and Duncan Sommerville. In space this symmetry is Euler’s formula in another form.
        </Prose>
        <Formula>
          <em>h</em><sub><em>i</em></sub> = <em>h</em><sub><em>d</em>−<em>i</em></sub>, and <em>h</em><sub><em>i</em></sub> is at most the number of ways to choose <em>i</em> things from <em>n</em> − <em>d</em> − 1 + <em>i</em>, for <em>i</em> ≤ <em>d</em>/2
        </Formula>
        <DeepDive title="Which rows are possible?" accentColor="rose">
          <p>McMullen also guessed the exact list of possible rows. Around 1980 Louis Billera and Carl Lee built a polytope for each row on the list, and Richard Stanley proved that no other row occurs. His proof turns the polytope into a space of algebraic geometry and uses the symmetry of its holes.</p>
          <p>There are spheres glued from simplices that are the surface of no polytope. Does the same list hold for all spheres made of simplices? Karim Adiprasito announced a proof in a preprint of December 2018. Stavros Papadakis and Vasiliki Petrotou gave a second one in 2020, and a preprint by all three goes further. We have not found Adiprasito’s first preprint in a journal as of 26 December 2026.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="The Farthest Corners" try="Press the search button several times and see how long to cross your solid can become." demo={<FarCornersDemo />} minHeight={1200}>
        <Prose>
          Walk along the edges from one corner to another. How many steps might you need? In space, Victor Klee found the exact answer: with <em>n</em> faces, never more than ⅔<em>n</em> − 1, rounded down. In 1957 Warren Hirsch asked whether in <em>d</em> dimensions <em>n</em> − <em>d</em> steps are always enough for a polytope with <em>n</em> walls. The question matters because the simplex method walks along edges, and no rule can be quicker than the shortest way.
        </Prose>
        <Prose>
          Hirsch’s hope held for half a century. In 2010 Francisco Santos built a polytope with 86 walls in 43 dimensions that needs more than 43 steps. His paper was refereed and appeared in 2012. But it misses by little, and that left the larger question: is the number of steps always below some fixed power of <em>n</em>? Gil Kalai and Daniel Kleitman proved in 1992 a limit that grows faster than any power, though much slower than 2<sup><em>n</em></sup>. Michael Todd made it (<em>n</em> − <em>d</em>)<sup>log<sub>2</sub> <em>d</em></sup> in 2014, and it has been improved a little since.
        </Prose>
        <Prose>
          On 24 November 2026 OpenAI published a preprint that answers no: it describes simple polytopes whose corners are farther apart than any power allows. A Lean proof comes with it. In December the volunteers of CSLib, a Lean library for computer science, rebuilt the whole proof on their own definitions. An AI agent working for Erik Demaine compared the formal statement with the preprint. The status on 26 December 2026 is: <strong>Lean proof, re-checked independently, not yet refereed</strong>. If it stands, no rule can make the simplex method quick on every problem, as long as it walks along the edges of the polytope it is given. Methods that go <Link href="/convexity-and-polytopes/through-the-middle" className={LINK}>through the middle</Link> are not touched by this.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>From four dimensions on, polytopes with any number of corners can have an edge between every two of them.</li>
          <li>For a given number of corners, the cyclic polytopes have the most faces of every kind, and stacked ones the fewest.</li>
          <li>Hirsch’s limit on the steps between corners is false. A preprint from November 2026 says that no fixed power is a limit either. Its Lean proof has been re-checked independently, but not yet refereed.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/convexity-and-polytopes/eulers-formula" className={LINK}>Euler’s Formula</Link> for the three-dimensional case, and <Link href="/convexity-and-polytopes/walking-the-edges" className={LINK}>Walking the Edges</Link> for the walk itself.
        </p>
      </SummaryCard>
    </ConvexityAndPolytopesPageLayout>
  );
}
